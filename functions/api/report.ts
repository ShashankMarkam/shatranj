// POST /api/report -> { username, reason: 'cheating' | 'abuse' | 'leaving' | 'offensive' | 'other', gameId? } or { postId, reason } for a club message
// Reports are only stored. The owner reads them on the dashboard site (see admin/); nothing happens to the reported player automatically.
import { readSession, reply, sameOrigin, type AuthEnv } from '../_lib/auth';

const REASONS = new Set(['cheating', 'abuse', 'leaving', 'offensive', 'other']);
const PER_DAY = 10;

export async function onRequestPost({ request, env }: { request: Request; env: AuthEnv }): Promise<Response> {
  if (!sameOrigin(request)) return reply({ error: 'origin' }, 403);
  const sub = await readSession(request, env.SESSION_SECRET, undefined, env.DB);
  if (!sub) return reply({ error: 'unauthorized' }, 401);
  let b: { username?: unknown; reason?: unknown; gameId?: unknown; postId?: unknown };
  try {
    b = (await request.json()) as typeof b;
  } catch {
    return reply({ error: 'invalid' }, 400);
  }
  if (!b || typeof b !== 'object') return reply({ error: 'invalid' }, 400);
  const reason = typeof b.reason === 'string' ? b.reason : '';
  const game = typeof b.gameId === 'string' && /^[a-z0-9]{8,24}$/.test(b.gameId) ? b.gameId : null;
  const postId = Number(b.postId) || 0;
  if (!REASONS.has(reason) || (!postId && typeof b.username !== 'string')) return reply({ error: 'invalid' }, 400);
  // a club message: only a member of that club can report it, and its text is kept with the report
  const post = postId ? await env.DB.prepare('SELECT x.sub AS sub, x.title AS title, x.body AS body FROM club_posts x JOIN club_members m ON m.club_id = x.club_id AND m.sub = ? WHERE x.id = ?').bind(sub, postId).first<{ sub: string; title: string; body: string }>() : null;
  const other = postId ? post : await env.DB.prepare('SELECT sub FROM players WHERE username = ?').bind((b.username as string).trim().toLowerCase()).first<{ sub: string }>();
  if (!other) return reply({ error: 'notFound' }, 404);
  if (other.sub === sub) return reply({ error: 'self' }, 400);
  // a game is evidence only when both of them played it
  const shared = game && (await env.DB.prepare('SELECT 1 AS x FROM games WHERE id = ?1 AND ((white_sub = ?2 AND black_sub = ?3) OR (white_sub = ?3 AND black_sub = ?2)) UNION SELECT 1 FROM live_games WHERE id = ?1 AND ((white = ?2 AND black = ?3) OR (white = ?3 AND black = ?2))').bind(game, sub, other.sub).first()) ? game : null;
  const now = Date.now();
  const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM reports WHERE reporter = ? AND created_at > ?').bind(sub, now - 86_400_000).first<{ n: number }>();
  if ((n?.n ?? 0) >= PER_DAY) return reply({ error: 'tooMany' }, 429);
  await env.DB.prepare('INSERT INTO reports (reporter, reported, game_id, reason, created_at, note) VALUES (?, ?, ?, ?, ?, ?)').bind(sub, other.sub, shared, reason, now, post ? `${post.title} ${post.body}`.trim() : null).run();
  return reply({ ok: true });
}
