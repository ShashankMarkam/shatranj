// GET /api/players?q=ab -> up to 8 players whose username starts with q, each with your relationship to them.
// GET /api/players?u=name -> one player's profile page: ratings, last 5 online games, and what you can do about them.
// Needs a session (the profile is public to players, not to the whole internet); a search needs at least two characters.
import { readSession, reply, type AuthEnv, type D1Like } from '../_lib/auth';
import { ratingRows } from '../_lib/ratings';
import { speedOf } from '../../src/live/game';

interface Found {
  sub: string;
  username: string;
  display_name: string;
  avatar: string;
  flair: string;
}

const AVATAR = "CASE WHEN substr(p.avatar, 1, 5) = 'data:' THEN '/api/avatar/' || p.username ELSE p.avatar END AS avatar, p.flair AS flair";

/** Someone who blocked you looks the same as someone who does not exist. */
async function profile(db: D1Like, sub: string, name: string): Promise<Response> {
  const p = await db
    .prepare(`SELECT p.sub AS sub, p.username AS username, p.display_name AS display_name, ${AVATAR}, p.accept_requests AS accept, p.last_seen AS last_seen FROM players p WHERE p.username = ?`)
    .bind(name)
    .first<Found & { accept: number; last_seen: number }>();
  if (!p || (await db.prepare('SELECT 1 AS x FROM blocks WHERE blocker = ? AND blocked = ?').bind(p.sub, sub).first())) return reply({ error: 'notFound' }, 404);
  const you = p.sub === sub;
  const blocked = Boolean(await db.prepare('SELECT 1 AS x FROM blocks WHERE blocker = ? AND blocked = ?').bind(sub, p.sub).first());
  const f = await db.prepare('SELECT requester, status FROM friendships WHERE (low = ? AND high = ?) OR (low = ? AND high = ?)').bind(sub, p.sub, p.sub, sub).first<{ requester: string; status: string }>();
  const relation = !f ? null : f.status === 'accepted' ? 'friend' : f.requester === sub ? 'sent' : 'received';
  // a request from someone with no username yet would never show up on the other side
  const named = Boolean(await db.prepare('SELECT 1 AS x FROM players WHERE sub = ?').bind(sub).first());
  // requests off means friends only, the same promise the leaderboard keeps
  const hidden = blocked || !(you || relation === 'friend' || p.accept !== 0);
  const games = hidden
    ? []
    : (await db.prepare('SELECT white_sub, white_username, black_username, result, tc_base, tc_inc, ended_at FROM games WHERE white_sub = ? OR black_sub = ? ORDER BY ended_at DESC LIMIT 5')
        .bind(p.sub, p.sub)
        .all<{ white_sub: string | null; white_username: string; black_username: string; result: string; tc_base: number; tc_inc: number; ended_at: number }>()).results;
  return reply({
    username: p.username,
    displayName: p.display_name,
    avatar: p.avatar,
    flair: p.flair,
    you,
    relation,
    blocked,
    hidden,
    canAdd: named && !you && !blocked && relation === null && p.accept !== 0,
    ...(relation === 'friend' && { lastSeen: p.last_seen }),
    ratings: hidden ? [] : (await ratingRows(db, p.sub)).map((r) => ({ speed: r.speed, rating: Math.round(r.rating), games: r.games })),
    games: games.map((g) => {
      const white = g.white_sub === p.sub;
      return {
        result: g.result === '1/2-1/2' ? 'draw' : (g.result === '1-0') === white ? 'won' : 'lost',
        speed: speedOf({ base: g.tc_base, inc: g.tc_inc }),
        opponent: white ? g.black_username : g.white_username,
        at: g.ended_at,
      };
    }),
  });
}

export async function onRequestGet({ request, env }: { request: Request; env: AuthEnv }): Promise<Response> {
  const sub = await readSession(request, env.SESSION_SECRET, undefined, env.DB);
  if (!sub) return reply({ error: 'unauthorized' }, 401);
  const url = new URL(request.url);
  const u = url.searchParams.get('u')?.toLowerCase();
  if (u !== undefined) return /^[a-z0-9_]{2,20}$/.test(u) ? profile(env.DB, sub, u) : reply({ error: 'notFound' }, 404);
  const q = (url.searchParams.get('q') ?? '').trim().toLowerCase().replace(/^@/, '');
  if (!/^[a-z0-9_]{2,20}$/.test(q)) return reply({ players: [] });
  const found = (
    await env.DB.prepare(
      `SELECT p.sub AS sub, p.username AS username, p.display_name AS display_name, ${AVATAR} FROM players p WHERE p.username LIKE ? ESCAPE '\\' AND p.sub != ? AND p.accept_requests = 1 AND NOT EXISTS (SELECT 1 FROM blocks b WHERE (b.blocker = ? AND b.blocked = p.sub) OR (b.blocker = p.sub AND b.blocked = ?)) ORDER BY p.username LIMIT 8`,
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
