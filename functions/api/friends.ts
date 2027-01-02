// GET  /api/friends  -> { friends, incoming, outgoing, challenges } for the signed-in player
// POST /api/friends  -> { action: 'request' | 'accept' | 'remove', username } or { action: 'dismiss', gameId }
//   request: ask a player to be friends (answering a request from them makes you friends at once)
//   accept:  accept a request someone sent you
//   remove:  end a friendship, or decline or cancel a request
//   dismiss: clear a challenge from your list
//   block / unblock: a blocked player cannot ask you to be friends or be paired with you; blocking also ends a friendship
//   setAccept: { value } whether strangers may send you friend requests (friends and challenges are unaffected)
//   setChallenges: { value } whether friends may send you game challenges
// Only usernames, display names and avatars leave the server (the public profile); user ids never do.
import { readSession, reply, sameOrigin, touchPlayer, type AuthEnv } from '../_lib/auth';

interface Ctx {
  request: Request;
  env: AuthEnv;
}
interface Person {
  username: string;
  display_name: string;
  avatar: string;
  flair: string;
  last_seen: number;
}

// a photo is fetched from /api/avatar/<username>, so it never travels inside a list
const AVATAR = "CASE WHEN substr(p.avatar, 1, 5) = 'data:' THEN '/api/avatar/' || p.username ELSE p.avatar END AS avatar, p.flair AS flair";
const MAX_PENDING = 50;
const CHALLENGE_MS = 60 * 60_000;
const DAILY_MS = 3 * 86_400_000; // as long as a daily game waits for its second player
// checked in the same statement that writes, so a block made meanwhile wins
const NOT_BLOCKED = 'NOT EXISTS (SELECT 1 FROM blocks WHERE (blocker = ?1 AND blocked = ?2) OR (blocker = ?2 AND blocked = ?1))';
const pair = (a: string, b: string): [string, string] => (a < b ? [a, b] : [b, a]);
const out = (p: Person) => ({ username: p.username, displayName: p.display_name, avatar: p.avatar, flair: p.flair, lastSeen: p.last_seen });

export async function onRequestGet({ request, env }: Ctx): Promise<Response> {
  const sub = await readSession(request, env.SESSION_SECRET, undefined, env.DB);
  if (!sub) return reply({ error: 'unauthorized' }, 401);
  const now = Date.now();
  await touchPlayer(env.DB, sub, now);
  const rows = (
    await env.DB.prepare(
      `SELECT f.status AS status, f.requester AS requester, p.sub AS sub, p.username AS username, p.display_name AS display_name, ${AVATAR}, p.last_seen AS last_seen
       FROM friendships f JOIN players p ON p.sub = CASE WHEN f.low = ? THEN f.high ELSE f.low END
       WHERE f.low = ? OR f.high = ?`,
    )
      .bind(sub, sub, sub)
      .all<Person & { status: string; requester: string; sub: string }>()
  ).results;
  const challenges = (
    await env.DB.prepare(
      `SELECT c.game_id AS game_id, c.tc_base AS tc_base, c.tc_inc AS tc_inc, p.username AS username, p.display_name AS display_name, ${AVATAR}, p.last_seen AS last_seen
       FROM challenges c JOIN players p ON p.sub = c.from_sub WHERE c.to_sub = ? AND c.created_at > CASE WHEN c.tc_base >= 86400 THEN ? ELSE ? END ORDER BY c.created_at DESC LIMIT 10`,
    )
      .bind(sub, now - DAILY_MS, now - CHALLENGE_MS)
      .all<Person & { game_id: string; tc_base: number; tc_inc: number }>()
  ).results;
  const blocked = (
    await env.DB.prepare(`SELECT p.username AS username, p.display_name AS display_name, ${AVATAR}, p.last_seen AS last_seen FROM blocks b JOIN players p ON p.sub = b.blocked WHERE b.blocker = ? ORDER BY b.created_at DESC`).bind(sub).all<Person>()
  ).results;
  const me = await env.DB.prepare('SELECT accept_requests AS a, accept_challenges AS c, username FROM players WHERE sub = ?').bind(sub).first<{ a: number; c: number; username: string }>();
  const turns0 = (await env.DB.prepare("SELECT COUNT(*) AS n FROM live_games WHERE (white = ? AND turn = 'w') OR (black = ? AND turn = 'b')").bind(sub, sub).first<{ n: number }>())?.n ?? 0;
  const races = (await env.DB.prepare('SELECT COUNT(*) AS n FROM races WHERE (a = ? AND a_score IS NULL) OR (b = ? AND b_score IS NULL)').bind(sub, sub).first<{ n: number }>())?.n ?? 0;
  const turns = turns0 + races;
  // what is new in your clubs: invitations, people asking to join the ones you run, and unread announcements, topics and events
  const clubs = (
    await env.DB.prepare(
      `SELECT c.id AS id, c.name AS name, c.icon AS icon, 'invite' AS type, 1 AS n, '' AS newest, 0 AS top FROM club_requests r JOIN clubs c ON c.id = r.club_id WHERE r.sub = ? AND r.invited = 1
       UNION ALL SELECT c.id, c.name, c.icon, 'request', COUNT(*), '', 0 FROM club_requests r JOIN clubs c ON c.id = r.club_id JOIN club_members m ON m.club_id = c.id AND m.sub = ? WHERE r.invited = 0 AND (c.owner = m.sub OR m.role = 'admin') GROUP BY c.id
       UNION ALL SELECT c.id, c.name, c.icon, 'news', COUNT(*), x.kind, MAX(x.id) FROM club_members m JOIN club_posts x ON x.club_id = m.club_id AND x.id > m.seen JOIN clubs c ON c.id = m.club_id
         WHERE m.sub = ? AND x.sub <> ? AND x.kind IN ('news', 'note', 'topic', 'event') AND ((x.kind IN ('news', 'note') AND (m.mute & 1) = 0) OR (x.kind = 'topic' AND (m.mute & 2) = 0) OR (x.kind = 'event' AND (m.mute & 4) = 0)) GROUP BY c.id
       LIMIT 20`,
    )
      .bind(sub, sub, sub, sub)
      .all<{ id: number; name: string; icon: string; type: string; n: number; newest: string }>()
  ).results;
  return reply({
    clubs,
    acceptRequests: me?.a !== 0,
    acceptChallenges: me?.c !== 0,
    username: me?.username,
    turns,
    races,
    blocked: blocked.map(out),
    friends: rows.filter((r) => r.status === 'accepted').sort((a, b) => b.last_seen - a.last_seen).map(out),
    incoming: rows.filter((r) => r.status === 'pending' && r.requester !== sub).map(out),
    outgoing: rows.filter((r) => r.status === 'pending' && r.requester === sub).map(out),
    challenges: challenges.map((c) => ({ ...out(c), gameId: c.game_id, base: c.tc_base, inc: c.tc_inc })),
  });
}

export async function onRequestPost({ request, env }: Ctx): Promise<Response> {
  if (!sameOrigin(request)) return reply({ error: 'origin' }, 403);
  const sub = await readSession(request, env.SESSION_SECRET, undefined, env.DB);
  if (!sub) return reply({ error: 'unauthorized' }, 401);
  let b: { action?: unknown; username?: unknown; gameId?: unknown; value?: unknown };
  try {
    b = (await request.json()) as typeof b;
  } catch {
    return reply({ error: 'invalid' }, 400);
  }
  if (!b || typeof b !== 'object') return reply({ error: 'invalid' }, 400);
  if (b.action === 'dismiss') {
    if (typeof b.gameId !== 'string') return reply({ error: 'invalid' }, 400);
    await env.DB.prepare('DELETE FROM challenges WHERE game_id = ? AND to_sub = ?').bind(b.gameId, sub).run();
    return reply({ ok: true });
  }
  if (b.action === 'setChallenges') {
    await env.DB.prepare('UPDATE players SET accept_challenges = ? WHERE sub = ?').bind(b.value === false ? 0 : 1, sub).run();
    return reply({ ok: true });
  }
  if (b.action === 'setAccept') {
    await env.DB.prepare('UPDATE players SET accept_requests = ? WHERE sub = ?').bind(b.value === false ? 0 : 1, sub).run();
    return reply({ ok: true });
  }
  const name = typeof b.username === 'string' ? b.username.trim().toLowerCase().replace(/^@/, '') : '';
  const other = await env.DB.prepare('SELECT sub, accept_requests AS accept FROM players WHERE username = ?').bind(name).first<{ sub: string; accept: number }>();
  if (!other) return reply({ error: 'notFound' }, 404);
  if (other.sub === sub) return reply({ error: 'self' }, 400);
  if (b.action === 'unblock') {
    await env.DB.prepare('DELETE FROM blocks WHERE blocker = ? AND blocked = ?').bind(sub, other.sub).run();
    return reply({ ok: true });
  }
  const [low, high] = pair(sub, other.sub);
  const row = await env.DB.prepare('SELECT requester, status FROM friendships WHERE low = ? AND high = ?').bind(low, high).first<{ requester: string; status: string }>();

  if (b.action === 'block') {
    await env.DB.prepare('INSERT OR IGNORE INTO blocks (blocker, blocked, created_at) VALUES (?, ?, ?)').bind(sub, other.sub, Date.now()).run();
    await env.DB.prepare('DELETE FROM friendships WHERE low = ? AND high = ?').bind(low, high).run();
    await env.DB.prepare('DELETE FROM challenges WHERE (from_sub = ? AND to_sub = ?) OR (from_sub = ? AND to_sub = ?)').bind(sub, other.sub, other.sub, sub).run();
    return reply({ ok: true });
  }
  if (b.action === 'remove') {
    await env.DB.prepare('DELETE FROM friendships WHERE low = ? AND high = ?').bind(low, high).run();
    return reply({ ok: true });
  }
  if (b.action === 'accept') {
    if (!row || row.status !== 'pending' || row.requester === sub) return reply({ error: 'noRequest' }, 404);
    await env.DB.prepare(`UPDATE friendships SET status = 'accepted' WHERE low = ?1 AND high = ?2 AND ${NOT_BLOCKED}`).bind(low, high).run();
    return reply({ ok: true });
  }
  if (b.action === 'request') {
    // someone who blocked you, or who turned requests off, looks the same as someone who does not exist
    const theyBlocked = await env.DB.prepare('SELECT 1 AS x FROM blocks WHERE blocker = ? AND blocked = ?').bind(other.sub, sub).first();
    if (theyBlocked || (other.accept === 0 && !row)) return reply({ error: 'notFound' }, 404);
    const iBlocked = await env.DB.prepare('SELECT 1 AS x FROM blocks WHERE blocker = ? AND blocked = ?').bind(sub, other.sub).first();
    if (iBlocked) return reply({ error: 'blocked' }, 409);
    if (row?.status === 'accepted') return reply({ error: 'already' }, 409);
    if (row?.requester === sub) return reply({ error: 'sent' }, 409);
    if (row) {
      // they already asked you: asking back is the same as accepting
      await env.DB.prepare(`UPDATE friendships SET status = 'accepted' WHERE low = ?1 AND high = ?2 AND ${NOT_BLOCKED}`).bind(low, high).run();
      return reply({ ok: true, status: 'accepted' });
    }
    const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM friendships WHERE requester = ? AND status = 'pending'").bind(sub).first<{ n: number }>();
    if ((n?.n ?? 0) >= MAX_PENDING) return reply({ error: 'tooMany' }, 429);
    await env.DB.prepare(`INSERT INTO friendships (low, high, requester, status, created_at) SELECT ?1, ?2, ?3, 'pending', ?4 WHERE ${NOT_BLOCKED} ON CONFLICT DO NOTHING`).bind(low, high, sub, Date.now()).run();
    return reply({ ok: true, status: 'pending' });
  }
  return reply({ error: 'invalid' }, 400);
}
