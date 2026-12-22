// GET /api/players?q=ab -> up to 8 players whose username starts with q, each with your relationship to them.
// Needs a session (the profile is public to players, not to the whole internet) and at least two characters.
import { readSession, reply, type AuthEnv } from '../_lib/auth';

interface Found {
  sub: string;
  username: string;
  display_name: string;
  avatar: string;
  flair: string;
}

export async function onRequestGet({ request, env }: { request: Request; env: AuthEnv }): Promise<Response> {
  const sub = await readSession(request, env.SESSION_SECRET);
  if (!sub) return reply({ error: 'unauthorized' }, 401);
  const q = (new URL(request.url).searchParams.get('q') ?? '').trim().toLowerCase().replace(/^@/, '');
  if (!/^[a-z0-9_]{2,20}$/.test(q)) return reply({ players: [] });
  const found = (
    await env.DB.prepare(
      "SELECT p.sub AS sub, p.username AS username, p.display_name AS display_name, CASE WHEN substr(p.avatar, 1, 5) = 'data:' THEN '/api/avatar/' || p.username ELSE p.avatar END AS avatar, p.flair AS flair FROM players p WHERE p.username LIKE ? ESCAPE '\\' AND p.sub != ? AND p.accept_requests = 1 AND NOT EXISTS (SELECT 1 FROM blocks b WHERE (b.blocker = ? AND b.blocked = p.sub) OR (b.blocker = p.sub AND b.blocked = ?)) ORDER BY p.username LIMIT 8",
    )
      .bind(`${q.replace(/_/g, '\\_')}%`, sub, sub, sub)
      .all<Found>()
  ).results;
  const mine = (
    await env.DB.prepare('SELECT low, high, requester, status FROM friendships WHERE low = ? OR high = ?').bind(sub, sub).all<{ low: string; high: string; requester: string; status: string }>()
  ).results;
  const relation = (other: string): 'friend' | 'sent' | 'received' | null => {
    const f = mine.find((m) => m.low === other || m.high === other);
    return !f ? null : f.status === 'accepted' ? 'friend' : f.requester === sub ? 'sent' : 'received';
  };
  return reply({ players: found.map((p) => ({ username: p.username, displayName: p.display_name, avatar: p.avatar, flair: p.flair, relation: relation(p.sub) })) });
}
