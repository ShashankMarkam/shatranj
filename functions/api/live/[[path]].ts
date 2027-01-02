// POST /api/live/new        -> create a game, returns {id}; the invite link is /g/<id>
// POST /api/live/seek       -> quick pairing: {base, inc, rated} each few seconds, answers {status:'waiting'} or {status:'matched', id}; {cancel:true} leaves
//                              with {arena: N} the pairing is only among members of that club arena, at its time control, unrated
// GET  /api/live/<id>/ws    -> WebSocket for one game
// Checks who you are, then hands the request to the shatranj-live Worker (service binding LIVE). Browsers never reach that Worker
// directly, and anything they put in an x-* header is dropped here, so the Worker can trust the identity headers it gets.
import { sessionExpiry, readSession, reply, sameOrigin, type AuthEnv } from '../../_lib/auth';
import { ratingHeaderFor } from '../../_lib/ratings';
import { isAllowedTc } from '../../../src/live/game';

interface Env extends AuthEnv {
  LIVE?: { fetch(input: string, init?: RequestInit): Promise<Response> };
}
interface Ctx {
  request: Request;
  env: Env;
  params: { path?: string | string[] };
}
interface PlayerRow {
  username: string;
  display_name: string;
  avatar: string;
  flair: string;
  rated_ban_until: number;
}

const randomId = (n = 12): string => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join('');
/** An icon name goes through as it is; a photo is fetched by the browser from /api/avatar/<username>. */
const avatarFor = (p: PlayerRow): string => (p.avatar.startsWith('data:') ? `/api/avatar/${p.username}` : p.avatar);

export async function onRequest({ request, env, params }: Ctx): Promise<Response> {
  if (!env.LIVE) return reply({ error: 'off' }, 503);
  if (!sameOrigin(request) && request.method !== 'GET') return reply({ error: 'origin' }, 403);
  const sub = await readSession(request, env.SESSION_SECRET, undefined, env.DB);
  if (!sub) return reply({ error: 'unauthorized' }, 401);
  const p = await env.DB.prepare('SELECT username, display_name, avatar, flair, rated_ban_until FROM players WHERE sub = ?').bind(sub).first<PlayerRow>();
  if (!p) return reply({ error: 'noUsername' }, 403);
  const headers = new Headers({ 'x-sub': sub, 'x-username': p.username, 'x-name': encodeURIComponent(p.display_name), 'x-avatar': avatarFor(p), 'x-flair': p.flair, 'x-ratings': await ratingHeaderFor(env.DB, sub) });
  const path = ([] as string[]).concat(params.path ?? []);

  if (request.method === 'POST' && path.length === 1 && path[0] === 'new') {
    let b: { base?: unknown; inc?: unknown; side?: unknown; to?: unknown; rated?: unknown };
    try {
      b = (await request.json()) as typeof b;
    } catch {
      return reply({ error: 'invalid' }, 400);
    }
    if (!b || typeof b !== 'object' || !isAllowedTc(b.base, b.inc)) return reply({ error: 'timeControl' }, 400);
    const rated = b.rated === true;
    if (rated && p.rated_ban_until > Date.now()) return reply({ error: 'ratedBan', until: p.rated_ban_until }, 403);
    // challenging a friend: they must be one, and the game shows up in their list
    let friend: string | null = null;
    if (typeof b.to === 'string' && b.to !== '') {
      const f = await env.DB.prepare(
        "SELECT p.sub AS sub, p.accept_challenges AS open FROM players p JOIN friendships f ON f.low = MIN(p.sub, ?) AND f.high = MAX(p.sub, ?) AND f.status = 'accepted' WHERE p.username = ?",
      )
        .bind(sub, sub, b.to.toLowerCase())
        .first<{ sub: string; open: number }>();
      if (!f) return reply({ error: 'notFriend' }, 403);
      if (f.open === 0) return reply({ error: 'closed' }, 403);
      const blocked = await env.DB.prepare('SELECT 1 AS x FROM blocks WHERE (blocker = ? AND blocked = ?) OR (blocker = ? AND blocked = ?)').bind(sub, f.sub, f.sub, sub).first();
      if (blocked) return reply({ error: 'notFriend' }, 403);
      friend = f.sub;
    }
    const id = randomId();
    const side = b.side === 'w' || b.side === 'b' ? b.side : 'random';
    const res = await env.LIVE.fetch(`https://live/game/${id}/create`, { method: 'POST', headers, body: JSON.stringify({ id, base: b.base, inc: b.inc, side, rated, ...(friend && { invitedSub: friend }) }) });
    if (!res.ok) return reply({ error: 'create' }, 502);
    if (friend) {
      const now = Date.now();
      // a daily invitation lasts as long as the game waits, a live one an hour
      await env.DB.prepare('DELETE FROM challenges WHERE created_at < CASE WHEN tc_base >= 86400 THEN ? ELSE ? END').bind(now - 3 * 86_400_000, now - 60 * 60_000).run();
      await env.DB.prepare('INSERT INTO challenges (game_id, from_sub, to_sub, tc_base, tc_inc, created_at) VALUES (?, ?, ?, ?, ?, ?)').bind(id, sub, friend, b.base, b.inc, now).run();
    }
    return reply({ id });
  }

  if (request.method === 'POST' && path.length === 1 && path[0] === 'seek') {
    const text = await request.text();
    let b: { rated?: unknown; cancel?: unknown; arena?: unknown; searchId?: unknown };
    try {
      b = JSON.parse(text) as typeof b;
    } catch {
      return reply({ error: 'invalid' }, 400);
    }
    if (!b || typeof b !== 'object') return reply({ error: 'invalid' }, 400);
    if (b.cancel !== true && b.rated === true && p.rated_ban_until > Date.now()) return reply({ error: 'ratedBan', until: p.rated_ban_until }, 403);
    let send = text;
    const arena = Number(b.arena) || 0;
    if (arena) {
      const a = await env.DB.prepare('SELECT a.base AS base, a.inc AS inc, a.starts_at AS starts_at, a.ends_at AS ends_at FROM club_arenas a JOIN club_members m ON m.club_id = a.club_id AND m.sub = ? WHERE a.id = ?').bind(sub, arena).first<{ base: number; inc: number; starts_at: number; ends_at: number }>();
      const now = Date.now();
      if (!a || (b.cancel !== true && (now < a.starts_at || now >= a.ends_at))) return reply({ error: 'arena' }, 403);
      headers.set('x-room', `arena:${arena}`);
      send = JSON.stringify({ base: a.base, inc: a.inc, rated: false, cancel: b.cancel === true, searchId: b.searchId });
    }
    const res = await env.LIVE.fetch('https://live/lobby/seek', { method: 'POST', headers, body: send });
    if (!res.ok) return reply({ error: 'seek' }, res.status === 400 ? 400 : 502);
    if (!arena) return new Response(res.body, { headers: { 'Content-Type': 'application/json' } });
    const out = (await res.json()) as { status?: string; id?: string; held?: boolean };
    if (out.status === 'matched' && out.id && !out.held) await env.DB.prepare('INSERT OR IGNORE INTO club_arena_games (arena_id, game_id) VALUES (?, ?)').bind(arena, out.id).run();
    return reply(out);
  }

  if (request.method === 'POST' && path.length === 2 && path[1] === 'decline' && /^[a-z0-9]{8,24}$/.test(path[0])) {
    const res = await env.LIVE.fetch(`https://live/game/${path[0]}/decline`, { method: 'POST', headers });
    return reply({ ok: res.ok }, res.ok ? 200 : 409);
  }

  if (request.method === 'GET' && path.length === 2 && path[1] === 'ws' && /^[a-z0-9]{8,24}$/.test(path[0])) {
    // A WebSocket is not covered by the browser's same-origin rule, so check where it came from. (The plain GET pre-flight sends no Origin and changes nothing.)
    if (request.headers.get('upgrade') === 'websocket' && request.headers.get('Origin') !== new URL(request.url).origin) return reply({ error: 'origin' }, 403);
    for (const h of ['upgrade', 'connection', 'sec-websocket-key', 'sec-websocket-version']) {
      const v = request.headers.get(h);
      if (v) headers.set(h, v);
    }
    headers.set('x-until', String(sessionExpiry(request)));
    return env.LIVE.fetch(`https://live/game/${path[0]}/ws`, { headers });
  }
  return reply({ error: 'notFound' }, 404);
}
