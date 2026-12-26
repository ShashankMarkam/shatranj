import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { makeSession, readSession, verifyGoogleIdToken, type D1Like } from '../../functions/_lib/auth';
import { onRequestDelete as sessionDelete, onRequestPost as sessionPost } from '../../functions/api/session';
import { onRequestPost as googlePost } from '../../functions/api/google';
import { onRequestDelete as syncDelete, onRequestGet as syncGet, onRequestPut as syncPut } from '../../functions/api/sync';

const CLIENT = 'client-123.apps.googleusercontent.com';
const SECRET = 'test-secret';
const NOW = Math.floor(Date.now() / 1000);
const b64u = (b: ArrayBuffer | string) => {
  const bytes = typeof b === 'string' ? new TextEncoder().encode(b) : new Uint8Array(b);
  let s = '';
  for (const x of bytes) s += String.fromCharCode(x);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

let pair: CryptoKeyPair;
let jwk: JsonWebKey;
beforeAll(async () => {
  pair = (await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify'])) as CryptoKeyPair;
  jwk = await crypto.subtle.exportKey('jwk', pair.publicKey);
});
afterEach(() => vi.unstubAllGlobals());

async function token(over: Record<string, unknown> = {}, kid = 'k1', signWith?: CryptoKey): Promise<string> {
  const head = b64u(JSON.stringify({ alg: 'RS256', kid }));
  const body = b64u(JSON.stringify({ iss: 'https://accounts.google.com', aud: CLIENT, sub: 'user-1', exp: NOW + 3600, ...over }));
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', signWith ?? pair.privateKey, new TextEncoder().encode(`${head}.${body}`));
  return `${head}.${body}.${b64u(sig)}`;
}
const stubCerts = () => vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ keys: [{ ...jwk, kid: 'k1' }] }))));

describe('verifyGoogleIdToken', () => {
  it('accepts a good token and returns the user id', async () => {
    stubCerts();
    expect(await verifyGoogleIdToken(await token(), CLIENT)).toBe('user-1');
  });
  it('rejects a wrong audience, wrong issuer, expired token, unknown key and bad signature', async () => {
    stubCerts();
    expect(await verifyGoogleIdToken(await token({ aud: 'someone-else' }), CLIENT)).toBeNull();
    expect(await verifyGoogleIdToken(await token({ iss: 'https://evil.test' }), CLIENT)).toBeNull();
    expect(await verifyGoogleIdToken(await token({ exp: NOW - 5 }), CLIENT)).toBeNull();
    expect(await verifyGoogleIdToken(await token({}, 'other-kid'), CLIENT)).toBeNull();
    const other = (await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify'])) as CryptoKeyPair;
    expect(await verifyGoogleIdToken(await token({}, 'k1', other.privateKey), CLIENT)).toBeNull();
    expect(await verifyGoogleIdToken('not.a.jwt', CLIENT)).toBeNull();
  });
});

describe('session cookie', () => {
  it('round-trips, and rejects tampering and expiry', async () => {
    const c = await makeSession(SECRET, 'user-1', NOW);
    const req = (cookie: string) => post('/api/sync', 'GET', undefined, { Cookie: `sh_session=${cookie}` });
    expect(await readSession(req(c), SECRET, NOW)).toBe('user-1');
    expect(await readSession(req(c.replace('user-1', 'user-2')), SECRET, NOW)).toBeNull();
    expect(await readSession(req(c), 'other-secret', NOW)).toBeNull();
    expect(await readSession(req(c), SECRET, NOW + 60 * 60 * 24 * 31)).toBeNull();
    expect(await readSession(post('/api/sync', 'GET'), SECRET, NOW)).toBeNull();
  });
});

function fakeDb(): D1Like & { rows: Map<string, string> } {
  const rows = new Map<string, string>();
  return {
    rows,
    prepare: (sql: string) => ({
      bind: (...v: unknown[]) => ({
        all: async <T,>() => ({ results: [] as T[] }),
        first: async <T,>() => (sql.startsWith('SELECT') && rows.has(String(v[0])) ? ({ data: rows.get(String(v[0])), updated_at: 1 } as T) : null),
        run: async () => {
          if (sql.startsWith('INSERT')) rows.set(String(v[0]), String(v[1]));
          if (sql.startsWith('DELETE')) rows.delete(String(v[0]));
        },
      }),
    }),
  };
}

const origin = 'https://shatranj.test';
// A plain object stands in for Request: browsers (and jsdom) refuse to let code set a Cookie header, a Worker does not.
const post = (path: string, method: string, body?: unknown, headers: Record<string, string> = {}): Request => {
  const h = new Map(Object.entries({ Origin: origin, ...headers }).map(([k, v]) => [k.toLowerCase(), v]));
  const text = body === undefined ? '' : JSON.stringify(body);
  return { url: `${origin}${path}`, method, headers: { get: (k: string) => h.get(k.toLowerCase()) ?? null }, text: async () => text, json: async () => JSON.parse(text) } as unknown as Request;
};

describe('/api/google, the way back on iPhones and iPads', () => {
  const env = () => ({ DB: fakeDb(), SESSION_SECRET: SECRET, GOOGLE_CLIENT_ID: CLIENT });
  const form = (fields: Record<string, string>, headers: Record<string, string> = {}) =>
    new Request('https://app.test/api/google', { method: 'POST', body: new URLSearchParams(fields), headers });
  it('signs in and returns to the page the person came from, with their name', async () => {
    stubCerts();
    const e = env();
    const res = await googlePost({ request: form({ credential: await token({ given_name: 'आशा' }), g_csrf_token: 'r4nd0m', state: '/play/friends' }, { Cookie: 'a=1; g_csrf_token=r4nd0m' }), env: e });
    expect([res.status, res.headers.get('Location')]).toEqual([303, '/play/friends']);
    const [note, session] = res.headers.getSetCookie();
    expect(note).toBe(`sh_back=${encodeURIComponent('आशा')}; Secure; SameSite=Lax; Path=/; Max-Age=60`);
    expect(session).toMatch(/^sh_session=.*HttpOnly; Secure; SameSite=Lax; Path=\/api/);
    expect((await syncGet({ request: post('/api/sync', 'GET', undefined, { Cookie: session.split(';')[0] }), env: e })).status).toBe(200);
  });
  it('refuses a form that did not come from Google, and a bad token, without a session', async () => {
    stubCerts();
    const good = await token();
    for (const request of [
      form({ credential: good, g_csrf_token: 'x' }, { Cookie: 'g_csrf_token=y' }),
      form({ credential: good, g_csrf_token: '' }, { Cookie: 'g_csrf_token=' }),
      form({ credential: good }, { Origin: 'https://evil.test' }),
      form({ credential: 'not.a.jwt' }, { Origin: 'https://accounts.google.com' }),
    ]) {
      const res = await googlePost({ request, env: env() });
      expect(res.headers.getSetCookie()).toEqual(['sh_back=!; Secure; SameSite=Lax; Path=/; Max-Age=60']);
    }
  });
  it('never sends anyone to another site', async () => {
    stubCerts();
    for (const state of ['https://evil.test', '//evil.test', '/\\evil.test', 'javascript:alert(1)'])
      expect((await googlePost({ request: form({ credential: await token(), state }, { Origin: 'https://accounts.google.com' }), env: env() })).headers.get('Location')).toBe('/');
  });
});

describe('/api/session and /api/sync', () => {
  it('signs in with a Google token, then saves, reads and erases a snapshot for that user only', async () => {
    stubCerts();
    const DB = fakeDb();
    const env = { DB, SESSION_SECRET: SECRET, GOOGLE_CLIENT_ID: CLIENT };
    const res = await sessionPost({ request: post('/api/session', 'POST', { credential: await token() }), env });
    expect(res.status).toBe(200);
    const set = res.headers.get('Set-Cookie') ?? '';
    expect(set).toMatch(/HttpOnly; Secure; SameSite=Lax; Path=\/api/);
    const cookie = set.split(';')[0];

    expect(await (await syncGet({ request: post('/api/sync', 'GET', undefined, { Cookie: cookie }), env })).json()).toMatchObject({ data: null });
    const snap = { v: 1, progress: [{ lessonId: 'a' }] };
    expect((await syncPut({ request: post('/api/sync', 'PUT', snap, { Cookie: cookie }), env })).status).toBe(200);
    expect(await (await syncGet({ request: post('/api/sync', 'GET', undefined, { Cookie: cookie }), env })).json()).toMatchObject({ data: snap });

    const bobCookie = `sh_session=${await makeSession(SECRET, 'bob')}`;
    // a tab that read user-1's copy must not save it under another sign-in
    const { owner } = (await (await syncGet({ request: post('/api/sync', 'GET', undefined, { Cookie: cookie }), env })).json()) as { owner: string };
    expect((await syncPut({ request: post('/api/sync', 'PUT', snap, { Cookie: bobCookie, 'X-Owner': owner }), env })).status).toBe(409);
    expect(await (await syncGet({ request: post('/api/sync', 'GET', undefined, { Cookie: bobCookie }), env })).json()).toMatchObject({ data: null });

    expect((await syncDelete({ request: post('/api/sync', 'DELETE', undefined, { Cookie: cookie }), env })).status).toBe(200);
    expect(DB.rows.size).toBe(0);
  });

  it('refuses callers with no session, foreign origins, junk and oversized bodies', async () => {
    const DB = fakeDb();
    const env = { DB, SESSION_SECRET: SECRET, GOOGLE_CLIENT_ID: CLIENT };
    const cookie = `sh_session=${await makeSession(SECRET, 'user-1')}`;
    expect((await syncGet({ request: post('/api/sync', 'GET'), env })).status).toBe(401);
    expect((await syncPut({ request: post('/api/sync', 'PUT', { v: 1 }, { Cookie: cookie, Origin: 'https://evil.test' }), env })).status).toBe(403);
    expect((await syncPut({ request: post('/api/sync', 'PUT', { nope: 1 }, { Cookie: cookie }), env })).status).toBe(400);
    expect((await syncPut({ request: post('/api/sync', 'PUT', { v: 1, pad: 'x'.repeat(950_000) }, { Cookie: cookie }), env })).status).toBe(413);
    expect((await sessionPost({ request: post('/api/session', 'POST', { credential: 5 }), env })).status).toBe(400);
    expect((await sessionPost({ request: post('/api/session', 'POST', { credential: 'x' }), env: { DB, GOOGLE_CLIENT_ID: CLIENT } })).status).toBe(503);
    expect(DB.rows.size).toBe(0);
    expect((await sessionDelete({ request: post('/api/session', 'DELETE'), env })).headers.get('Set-Cookie')).toContain('Max-Age=0');
  });
});
