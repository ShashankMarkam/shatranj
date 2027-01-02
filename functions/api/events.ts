// POST /api/events -> { name, key? }. Adds one to a daily counter. Nothing identifies the sender: no cookie, no account, no IP is kept.
// The owner sees app opens on the dashboard site (see admin/); every total is in the Cloudflare dashboard:  SELECT name, key, SUM(n) FROM events_daily GROUP BY name, key;
import { reply, sameOrigin, type D1Like } from '../_lib/auth';

/** Only these events, and for each the exact shape its key may have, so the table cannot be filled with junk. */
const SHAPES: Record<string, RegExp> = {
  app_open: /^$/,
  lesson_done: /^L\d{1,2}-U\d{2}-\d{2}$/,
  puzzle_done: /^(solved|missed)$/,
  game_done: /^(bot|live)$/,
};

export async function onRequestPost({ request, env }: { request: Request; env: { DB: D1Like } }): Promise<Response> {
  if (!sameOrigin(request)) return reply({ error: 'origin' }, 403);
  let b: { name?: unknown; key?: unknown } | null;
  try {
    b = (await request.json()) as typeof b;
  } catch {
    return reply({ error: 'invalid' }, 400);
  }
  if (!b || typeof b !== 'object') return reply({ error: 'invalid' }, 400);
  const key = typeof b.key === 'string' ? b.key : '';
  const shape = typeof b.name === 'string' && Object.hasOwn(SHAPES, b.name) ? SHAPES[b.name] : undefined;
  if (!shape || !shape.test(key)) return reply({ error: 'invalid' }, 400);
  const day = new Date().toISOString().slice(0, 10);
  await env.DB.prepare('INSERT INTO events_daily (day, name, key, n) VALUES (?, ?, ?, 1) ON CONFLICT(day, name, key) DO UPDATE SET n = n + 1').bind(day, b.name as string, key).run();
  return reply({ ok: true });
}
