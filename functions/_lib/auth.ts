// Shared by /api/session and /api/sync. Everything here sits on a trust boundary: a Google ID token comes in, and
// we answer with our own signed session cookie, so no other code ever has to look at a Google token.
export interface D1Like {
  prepare(sql: string): { bind(...values: unknown[]): { first<T>(): Promise<T | null>; all<T>(): Promise<{ results: T[] }>; run(): Promise<unknown> } };
}
export interface AuthEnv {
  DB: D1Like;
  /** Secret (set with `wrangler pages secret put`); signs the session cookie. */
  SESSION_SECRET?: string;
  /** The public Google OAuth client id; the only audience we accept. */
  GOOGLE_CLIENT_ID?: string;
}

/** Note that a signed-in player is using the app. One write at most every five minutes per player; a no-op for people with no public profile yet. */
export const touchPlayer = (db: D1Like, sub: string, now = Date.now()): Promise<unknown> =>
  db.prepare('UPDATE players SET last_seen = ? WHERE sub = ? AND last_seen < ?').bind(now, sub, now - 300_000).run();

export const COOKIE = 'sh_session';
export const SESSION_SECONDS = 60 * 60 * 24 * 30;
const GOOGLE_CERTS = 'https://www.googleapis.com/oauth2/v3/certs';

type Jwk = JsonWebKey & { kid?: string };
let certsCache: { at: number; keys: Jwk[] } | null = null;
async function googleKey(kid: string): Promise<Jwk | undefined> {
  const held = certsCache && Date.now() - certsCache.at < 3_600_000 ? certsCache.keys.find((k) => k.kid === kid) : undefined;
  if (held) return held; // an unknown key id means Google rotated: fetch again
  const certs = (await (await fetch(GOOGLE_CERTS, { signal: AbortSignal.timeout(10_000) })).json()) as { keys?: Jwk[] };
  certsCache = { at: Date.now(), keys: certs.keys ?? [] };
  return certsCache.keys.find((k) => k.kid === kid);
}

const enc = new TextEncoder();
const b64u = (bytes: ArrayBuffer | Uint8Array): string => {
  let s = '';
  for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const unb64u = (s: string): Uint8Array<ArrayBuffer> => {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(s.length / 4) * 4, '='));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
};
const json = <T>(s: string): T => JSON.parse(new TextDecoder().decode(unb64u(s))) as T;

/** Verify a Google ID token (RS256, Google's published keys) and return the stable user id (`sub`), or null. */
export async function verifyGoogleIdToken(token: string, clientId: string, nowSeconds = Math.floor(Date.now() / 1000)): Promise<string | null> {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const header = json<{ alg?: string; kid?: string }>(parts[0]);
    if (header.alg !== 'RS256' || !header.kid) return null;
    const jwk = await googleKey(header.kid);
    if (!jwk) return null;
    const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, unb64u(parts[2]), enc.encode(`${parts[0]}.${parts[1]}`));
    if (!ok) return null;
    const p = json<{ iss?: string; aud?: string; exp?: number; sub?: string }>(parts[1]);
    if (p.iss !== 'accounts.google.com' && p.iss !== 'https://accounts.google.com') return null;
    if (p.aud !== clientId || !p.sub || typeof p.exp !== 'number' || p.exp <= nowSeconds) return null;
    return p.sub;
  } catch {
    return null;
  }
}

/** The first name inside a token that has already been verified. */
export function firstName(token: string): string {
  const p = json<{ given_name?: string; name?: string }>(token.split('.')[1]);
  return p.given_name ?? p.name ?? '';
}

async function hmac(secret: string, data: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64u(await crypto.subtle.sign('HMAC', key, enc.encode(data)));
}

export async function makeSession(secret: string, sub: string, nowSeconds = Math.floor(Date.now() / 1000)): Promise<string> {
  const body = `${sub}.${nowSeconds + SESSION_SECONDS}`;
  return `${body}.${await hmac(secret, body)}`;
}

/** The user id inside a valid, unexpired session cookie, or null. */
export async function readSession(request: Request, secret: string | undefined, nowSeconds = Math.floor(Date.now() / 1000), db?: D1Like): Promise<string | null> {
  if (!secret) return null;
  const raw = request.headers.get('Cookie')?.split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
  const m = raw?.match(/^([\w-]+)\.(\d+)\.([\w-]+)$/);
  if (!m) return null;
  const [, sub, exp, sig] = m;
  if (Number(exp) <= nowSeconds) return null;
  const want = await hmac(secret, `${sub}.${exp}`);
  // constant-time-ish compare: equal length, then accumulate differences
  if (want.length !== sig.length) return null;
  let diff = 0;
  for (let i = 0; i < want.length; i++) diff |= want.charCodeAt(i) ^ sig.charCodeAt(i);
  if (diff !== 0) return null;
  if (db) {
    if ((await db.prepare('SELECT 1 AS ended FROM ended_sessions WHERE token_hash = ?').bind(await subjectHash(raw!)).first<{ ended: number }>())?.ended) return null;
    const revoked = await revocationFor(db, sub);
    if (revoked && (revoked.pending === 1 || (Number(exp) - SESSION_SECONDS) * 1000 <= revoked.revoked_at)) return null;
  }
  return sub;
}

/** Signing out: this token stops working everywhere, even if a copy of it is still around. */
export async function endSession(request: Request, secret: string | undefined, db: D1Like, nowSeconds = Math.floor(Date.now() / 1000)): Promise<void> {
  const raw = request.headers.get('Cookie')?.split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
  if (!raw || !(await readSession(request, secret, nowSeconds))) return; // only a genuine token is worth remembering
  await db.prepare('DELETE FROM ended_sessions WHERE expires < ?').bind(nowSeconds).run();
  await db.prepare('INSERT OR IGNORE INTO ended_sessions (token_hash, expires) VALUES (?, ?)').bind(await subjectHash(raw), Number(raw.split('.')[1])).run();
}

/** When the caller's sign-in runs out, in seconds. Only meaningful after readSession has accepted it. */
export const sessionExpiry = (request: Request): number => Number(request.headers.get('Cookie')?.split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`))?.split('.')[1]) || 0;

export const cookieHeader = (value: string, maxAge: number): string =>
  `${COOKIE}=${value}; HttpOnly; Secure; SameSite=Lax; Path=/api; Max-Age=${maxAge}`;

export function reply(body: unknown, status = 200, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...extra } });
}

/** Writes must come from our own pages (cookie auth, so this is the CSRF guard). */
export const sameOrigin = (request: Request): boolean => request.headers.get('Origin') === new URL(request.url).origin;

export async function subjectHash(sub: string): Promise<string> {
  const bytes = await crypto.subtle.digest('SHA-256', enc.encode(sub));
  return [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2,'0')).join('');
}
export async function revocationFor(db: D1Like, sub: string): Promise<{ revoked_at: number; pending: number } | null> {
  return db.prepare('SELECT revoked_at,pending FROM account_revocations WHERE subject_hash=?').bind(await subjectHash(sub)).first<{revoked_at:number;pending:number}>();
}
export async function validGameAccount(db: D1Like, sub: string, createdAt: number): Promise<boolean> {
  const r = await revocationFor(db,sub);
  return !r || (r.pending !== 1 && !(r.revoked_at >= createdAt));
}
