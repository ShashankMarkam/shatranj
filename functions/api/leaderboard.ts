// GET /api/leaderboard?speed=blitz&scope=all|friends -> the best 50 rated players of that speed, plus your own rating.
// scope=week is the weekly arena: points from rated games finished since Monday 00:00 UTC (win 2, draw 1), so every rated game is an entry.
// scope=hour is the same for the hour now running. The week's answer also names your league, set by last week's points.
// ?club=ID ranks the members of a club you belong to.
// Needs a session. Only players with at least MIN_GAMES rated games appear, so one lucky game cannot top the list.
// Players who switched off "strangers may find me" appear to friends only; blocked pairs never see each other.
import { readSession, reply, type AuthEnv } from '../_lib/auth';

const SPEEDS = ['bullet', 'blitz', 'rapid', 'classical', 'daily'];
const MIN_GAMES = 5;
const BAND: Record<string, string> = {
  bullet: 'tc_base < 86400 AND tc_base + 40 * tc_inc < 180',
  blitz: 'tc_base < 86400 AND tc_base + 40 * tc_inc >= 180 AND tc_base + 40 * tc_inc < 480',
  rapid: 'tc_base < 86400 AND tc_base + 40 * tc_inc >= 480 AND tc_base + 40 * tc_inc < 1500',
  classical: 'tc_base < 86400 AND tc_base + 40 * tc_inc >= 1500',
  daily: 'tc_base >= 86400',
};
const monday = (now: number): number => { const d = new Date(now); d.setUTCHours(0, 0, 0, 0); return d.getTime() - ((d.getUTCDay() + 6) % 7) * 86_400_000; };
const LEAGUES: [number, string][] = [[40, 'diamond'], [20, 'gold'], [10, 'silver'], [1, 'bronze'], [0, 'wood']];
export const leagueOf = (points: number): string => LEAGUES.find(([min]) => points >= min)![1];
const AVATAR = "CASE WHEN substr(p.avatar, 1, 5) = 'data:' THEN '/api/avatar/' || p.username ELSE p.avatar END AS avatar, p.flair AS flair";
const FRIENDS = "SELECT CASE WHEN low = ? THEN high ELSE low END FROM friendships WHERE status = 'accepted' AND (low = ? OR high = ?)";

interface Row {
  username: string;
  display_name: string;
  avatar: string;
  flair: string;
  rating: number;
  games: number;
  mine: number;
}

export async function onRequestGet({ request, env }: { request: Request; env: AuthEnv }): Promise<Response> {
  const sub = await readSession(request, env.SESSION_SECRET, undefined, env.DB);
  if (!sub) return reply({ error: 'unauthorized' }, 401);
  const q = new URL(request.url).searchParams;
  const speed = q.get('speed') ?? 'blitz';
  if (!SPEEDS.includes(speed)) return reply({ error: 'invalid' }, 400);
  const scope = q.get('scope');
  if (scope === 'week' || scope === 'hour') {
    const since = scope === 'week' ? monday(Date.now()) : Date.now() - (Date.now() % 3_600_000);
    const rows = (
      await env.DB.prepare(
        `SELECT p.username AS username, p.display_name AS display_name, ${AVATAR}, SUM(g.pts) AS rating, COUNT(*) AS games, p.sub = ? AS mine
         FROM (
           SELECT white_sub AS sub, CASE result WHEN '1-0' THEN 2 WHEN '1/2-1/2' THEN 1 ELSE 0 END AS pts FROM games WHERE rated = 1 AND ended_at >= ? AND ${BAND[speed]}
           UNION ALL
           SELECT black_sub, CASE result WHEN '0-1' THEN 2 WHEN '1/2-1/2' THEN 1 ELSE 0 END FROM games WHERE rated = 1 AND ended_at >= ? AND ${BAND[speed]}
         ) g JOIN players p ON p.sub = g.sub
         WHERE (p.accept_requests = 1 OR p.sub = ?)
           AND NOT EXISTS (SELECT 1 FROM blocks b WHERE (b.blocker = ? AND b.blocked = p.sub) OR (b.blocker = p.sub AND b.blocked = ?))
         GROUP BY p.sub ORDER BY rating DESC, games, p.username`,
      )
        .bind(sub, since, since, sub, sub, sub)
        .all<Row>()
    ).results;
    // shortcut: every scorer of the week is read so your own line shows below 50th; rank in SQL if the list grows large
    const mine = rows.find((r) => r.mine === 1);
    let league: string | undefined;
    if (scope === 'week') {
      const last = await env.DB.prepare(
        `SELECT SUM(CASE WHEN result = '1/2-1/2' THEN 1 WHEN (result = '1-0' AND white_sub = ?) OR (result = '0-1' AND black_sub = ?) THEN 2 ELSE 0 END) AS n
         FROM games WHERE rated = 1 AND ended_at >= ? AND ended_at < ? AND (white_sub = ? OR black_sub = ?)`,
      ).bind(sub, sub, since - 7 * 86_400_000, since, sub, sub).first<{ n: number | null }>();
      league = leagueOf(last?.n ?? 0);
    }
    return reply({ minGames: 0, week: true, league, me: mine ? { rating: mine.rating, games: mine.games } : null, players: rows.slice(0, 50).map((r) => ({ username: r.username, displayName: r.display_name, avatar: r.avatar, flair: r.flair, rating: r.rating, games: r.games, you: r.mine === 1 })) });
  }
  const club = Number(q.get('club')) || 0;
  if (club && !(await env.DB.prepare('SELECT 1 AS x FROM club_members WHERE club_id = ? AND sub = ?').bind(club, sub).first())) return reply({ error: 'forbidden' }, 403);
  const friends = scope === 'friends';
  const who = club ? 'p.sub IN (SELECT sub FROM club_members WHERE club_id = ?)' : friends ? `(p.sub = ? OR p.sub IN (${FRIENDS}))` : '(p.accept_requests = 1 OR p.sub = ?)';
  const rows = (
    await env.DB.prepare(
      `SELECT p.username AS username, p.display_name AS display_name, ${AVATAR}, r.rating AS rating, r.games AS games, p.sub = ? AS mine
       FROM ratings r JOIN players p ON p.sub = r.sub
       WHERE r.speed = ? AND r.games >= ? AND ${who}
         AND NOT EXISTS (SELECT 1 FROM blocks b WHERE (b.blocker = ? AND b.blocked = p.sub) OR (b.blocker = p.sub AND b.blocked = ?))
       ORDER BY r.rating DESC, r.games DESC, p.username LIMIT 50`,
    )
      // a club is small, so anyone with one rated game is listed
      .bind(...[sub, speed, club ? 1 : MIN_GAMES, ...(club ? [club] : friends ? [sub, sub, sub, sub] : [sub]), sub, sub])
      .all<Row>()
  ).results;
  const me = await env.DB.prepare('SELECT rating, games FROM ratings WHERE sub = ? AND speed = ?').bind(sub, speed).first<{ rating: number; games: number }>();
  return reply({
    minGames: club ? 1 : MIN_GAMES,
    me: me ? { rating: Math.round(me.rating), games: me.games } : null,
    players: rows.map((r) => ({ username: r.username, displayName: r.display_name, avatar: r.avatar, flair: r.flair, rating: Math.round(r.rating), games: r.games, you: r.mine === 1 })),
  });
}
