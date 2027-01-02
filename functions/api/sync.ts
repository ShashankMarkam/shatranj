// GET /api/sync    -> your saved progress (or {data:null} when there is none yet)
// PUT /api/sync    -> save it (one JSON snapshot per Google user)
// DELETE /api/sync -> erase your cloud copy
// Only the Google user id, the snapshot, and when it was first and last saved are stored: no email, no name, no game history.
import { readSession, reply, sameOrigin, touchPlayer, type AuthEnv } from '../_lib/auth';

interface Ctx {
  request: Request;
  env: AuthEnv;
}

const MAX_BYTES = 900_000; // a D1 row holds up to 2 MB; stay well under

/** Tells a device whose progress this is, without giving out the Google user id. */
async function ownerId(sub: string): Promise<string> {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(sub));
  return [...new Uint8Array(hash).slice(0, 8)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function onRequestGet({ request, env }: Ctx): Promise<Response> {
  const sub = await readSession(request, env.SESSION_SECRET, undefined, env.DB);
  if (!sub) return reply({ error: 'unauthorized' }, 401);
  await touchPlayer(env.DB, sub);
  const row = await env.DB.prepare('SELECT data, updated_at FROM sync WHERE sub = ?').bind(sub).first<{ data: string; updated_at: number }>();
  const owner = await ownerId(sub);
  return reply(row ? { owner, data: JSON.parse(row.data), updatedAt: row.updated_at } : { owner, data: null });
}

export async function onRequestPut({ request, env }: Ctx): Promise<Response> {
  if (!sameOrigin(request)) return reply({ error: 'origin' }, 403);
  const sub = await readSession(request, env.SESSION_SECRET, undefined, env.DB);
  if (!sub) return reply({ error: 'unauthorized' }, 401);
  // another tab may have signed in as someone else since this device read the cloud copy
  const meant = request.headers.get('X-Owner');
  if (meant && meant !== (await ownerId(sub))) return reply({ error: 'owner' }, 409);
  const text = await request.text();
  if (new TextEncoder().encode(text).length > MAX_BYTES) return reply({ error: 'tooLarge' }, 413);
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return reply({ error: 'invalid' }, 400);
  }
  if (typeof data !== 'object' || data === null || (data as { v?: unknown }).v !== 1) return reply({ error: 'invalid' }, 400);
  const rows = (x: unknown) => x === undefined || (Array.isArray(x) && x.every((r) => !!r && typeof r === 'object'));
  if (!['progress', 'units', 'daily', 'badges', 'puzzleLog', 'openingRep', 'openingCards', 'reviewCards'].every((k) => rows((data as Record<string, unknown>)[k]))) return reply({ error: 'invalid' }, 400);
  const revision = request.headers.get('X-Sync-Revision');
  if (revision !== null) {
    const expected = Number(revision);
    if (!Number.isSafeInteger(expected) || expected < 0) return reply({error:'invalid'},400);
    const now = Math.max(Date.now(),expected+1);
    const saved = expected === 0
      ? await env.DB.prepare('INSERT INTO sync (sub,data,updated_at,created_at) VALUES (?,?,?,?) ON CONFLICT(sub) DO NOTHING RETURNING updated_at').bind(sub,text,now,now).first()
      : await env.DB.prepare('UPDATE sync SET data=?,updated_at=? WHERE sub=? AND updated_at=? RETURNING updated_at').bind(text,now,sub,expected).first();
    return saved ? reply({ok:true,updatedAt:now}) : reply({error:'conflict'},409);
  }
  await env.DB.prepare('INSERT INTO sync (sub, data, updated_at, created_at) VALUES (?1, ?2, ?3, ?3) ON CONFLICT(sub) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at')
    .bind(sub, text, Date.now())
    .run();
  return reply({ ok: true });
}

export async function onRequestDelete({ request, env }: Ctx): Promise<Response> {
  if (!sameOrigin(request)) return reply({ error: 'origin' }, 403);
  const sub = await readSession(request, env.SESSION_SECRET, undefined, env.DB);
  if (!sub) return reply({ error: 'unauthorized' }, 401);
  await env.DB.prepare('DELETE FROM sync WHERE sub = ?').bind(sub).run();
  return reply({ ok: true });
}
