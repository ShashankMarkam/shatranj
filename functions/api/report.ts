// POST /api/report -> { username, reason: 'cheating' | 'abuse' | 'leaving' | 'offensive' | 'other', gameId? }
// Reports are only stored. The owner reads the `reports` table in the Cloudflare dashboard; nothing happens to the reported player automatically.
import { readSession, reply, sameOrigin, type AuthEnv } from '../_lib/auth';

const REASONS = new Set(['cheating', 'abuse', 'leaving', 'offensive', 'other']);
const PER_DAY = 10;

export async function onRequestPost({ request, env }: { request: Request; env: AuthEnv }): Promise<Response> {
  if (!sameOrigin(request)) return reply({ error: 'origin' }, 403);
  const sub = await readSession(request, env.SESSION_SECRET);
  if (!sub) return reply({ error: 'unauthorized' }, 401);
  let b: { username?: unknown; reason?: unknown; gameId?: unknown };
  try {
    b = (await request.json()) as typeof b;
  } catch {
    return reply({ error: 'invalid' }, 400);
  }
  const reason = typeof b.reason === 'string' ? b.reason : '';
  const game = typeof b.gameId === 'string' && /^[a-z0-9]{8,24}$/.test(b.gameId) ? b.gameId : null;
  if (!REASONS.has(reason) || typeof b.username !== 'string') return reply({ error: 'invalid' }, 400);
  const other = await env.DB.prepare('SELECT sub FROM players WHERE username = ?').bind(b.username.trim().toLowerCase()).first<{ sub: string }>();
  if (!other) return reply({ error: 'notFound' }, 404);
  if (other.sub === sub) return reply({ error: 'self' }, 400);
  const now = Date.now();
  const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM reports WHERE reporter = ? AND created_at > ?').bind(sub, now - 86_400_000).first<{ n: number }>();
  if ((n?.n ?? 0) >= PER_DAY) return reply({ error: 'tooMany' }, 429);
  await env.DB.prepare('INSERT INTO reports (reporter, reported, game_id, reason, created_at) VALUES (?, ?, ?, ?, ?)').bind(sub, other.sub, game, reason, now).run();
  return reply({ ok: true });
}
