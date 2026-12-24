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

export async function onRequestGet({ request, env }: Ctx): Promise<Response> {
  const sub = await readSession(request, env.SESSION_SECRET);
  if (!sub) return reply({ error: 'unauthorized' }, 401);
  await touchPlayer(env.DB, sub);
  const row = await env.DB.prepare('SELECT data, updated_at FROM sync WHERE sub = ?').bind(sub).first<{ data: string; updated_at: number }>();
  return reply(row ? { data: JSON.parse(row.data), updatedAt: row.updated_at } : { data: null });
}

export async function onRequestPut({ request, env }: Ctx): Promise<Response> {
  if (!sameOrigin(request)) return reply({ error: 'origin' }, 403);
  const sub = await readSession(request, env.SESSION_SECRET);
  if (!sub) return reply({ error: 'unauthorized' }, 401);
  const text = await request.text();
  if (text.length > MAX_BYTES) return reply({ error: 'tooLarge' }, 413);
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return reply({ error: 'invalid' }, 400);
  }
  if (typeof data !== 'object' || data === null || (data as { v?: unknown }).v !== 1) return reply({ error: 'invalid' }, 400);
  await env.DB.prepare('INSERT INTO sync (sub, data, updated_at, created_at) VALUES (?1, ?2, ?3, ?3) ON CONFLICT(sub) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at')
    .bind(sub, text, Date.now())
    .run();
  return reply({ ok: true });
}

export async function onRequestDelete({ request, env }: Ctx): Promise<Response> {
  if (!sameOrigin(request)) return reply({ error: 'origin' }, 403);
  const sub = await readSession(request, env.SESSION_SECRET);
  if (!sub) return reply({ error: 'unauthorized' }, 401);
  await env.DB.prepare('DELETE FROM sync WHERE sub = ?').bind(sub).run();
  return reply({ ok: true });
}
