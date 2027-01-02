// Club events. Three kinds: team matches (club against club, one daily game a board), arenas (members of one club play each other
// for a set time) and vote chess (two clubs, each side votes on its move). Coordinators and above run them; members play.
// GET  /api/club-events?club=7 -> that club's events | ?match=ID | ?arena=ID | ?vote=ID (the last three with &club=7)
// POST /api/club-events        -> { action: 'challenge' | 'accept' | 'decline' | 'signup' | 'withdraw' | 'start' | 'arena' | 'vote' | 'resign', club, ... }
import { Chess } from 'chess.js';
import { readSession, reply, sameOrigin, type AuthEnv, type D1Like } from '../_lib/auth';
import { announceEvent, atLeast, AVATAR, logAction, roleIn, type Role } from '../_lib/clubs';
import { isAllowedTc, speedOf } from '../../src/live/game';

interface Env extends AuthEnv {
  LIVE?: { fetch(input: string, init?: RequestInit): Promise<Response> };
}
interface Ctx {
  request: Request;
  env: Env;
}
interface Match { id: number; club_a: number; club_b: number; base: number; status: string; created_at: number }
interface Arena { id: number; club_id: number; base: number; inc: number; starts_at: number; ends_at: number }
interface Vote { id: number; club_a: number; club_b: number; moves: string; hours: number; turn_ends: number; status: string; result: string }

// shortcut: a match has at most 8 boards, because one request can only do a limited number of database reads and game starts
export const MAX_BOARDS = 8;
const MAX_OPEN = 5;
const DAILY = [86400, 3 * 86400, 7 * 86400];
const HOUR = 3600_000;
// a match whose games are all over no longer counts against the limit (nothing moves its status on from 'playing')
const OPEN_MATCH = "(status IN ('asked', 'open') OR (status = 'playing' AND EXISTS (SELECT 1 FROM club_match_games g JOIN live_games l ON l.id = g.game_id WHERE g.match_id = club_matches.id)))";

const rows = async <T,>(db: D1Like, sql: string, ...v: (string | number)[]) => (await db.prepare(sql).bind(...v).all<T>()).results;
const row = <T,>(db: D1Like, sql: string, ...v: (string | number)[]) => db.prepare(sql).bind(...v).first<T>();
const n = async (db: D1Like, sql: string, ...v: (string | number)[]) => (await row<{ n: number }>(db, sql, ...v))?.n ?? 0;
const club = async (db: D1Like, id: number) => (await row<{ id: number; name: string; icon: string; private: number }>(db, 'SELECT id, name, icon, private FROM clubs WHERE id = ?', id)) ?? { id, name: '', icon: 'person', private: 0 };

/** Results of a match's boards. A game that is neither finished nor running was abandoned and counts for nobody. */
async function boards(db: D1Like, m: Match) {
  const list = await rows<{ board: number; game_id: string; white_club: number; result: string | null; live: string | null; white: string | null; black: string | null; white_sub: string | null; black_sub: string | null }>(db,
    `SELECT g.board AS board, g.game_id AS game_id, g.white_club AS white_club, x.result AS result, l.id AS live,
       COALESCE(x.white_username, l.white_name) AS white, COALESCE(x.black_username, l.black_name) AS black,
       COALESCE(x.white_sub, l.white) AS white_sub, COALESCE(x.black_sub, l.black) AS black_sub
     FROM club_match_games g LEFT JOIN games x ON x.id = g.game_id LEFT JOIN live_games l ON l.id = g.game_id WHERE g.match_id = ? ORDER BY g.board`, m.id);
  const score: Record<number, number> = { [m.club_a]: 0, [m.club_b]: 0 };
  for (const b of list) {
    const black = b.white_club === m.club_a ? m.club_b : m.club_a;
    if (b.result === '1-0') score[b.white_club] += 1;
    else if (b.result === '0-1') score[black] += 1;
    else if (b.result) { score[b.white_club] += 0.5; score[black] += 0.5; }
  }
  return { score, done: list.length > 0 && list.every((b) => b.result || !b.live), list };
}

/** Play the most voted move when the time is up. Nobody voted: the side gets the same time again. */
async function settle(db: D1Like, v: Vote, now: number): Promise<Vote> {
  if (v.status !== 'playing' || now < v.turn_ends) return v;
  const moves = v.moves ? v.moves.split(' ') : [];
  const top = await row<{ move: string }>(db, 'SELECT move FROM club_votes WHERE game_id = ? AND ply = ? GROUP BY move ORDER BY COUNT(*) DESC, move LIMIT 1', v.id, moves.length);
  const next: Vote = { ...v, turn_ends: now + v.hours * HOUR };
  if (top) {
    const chess = replay(moves);
    chess.move(parts(top.move));
    next.moves = [...moves, top.move].join(' ');
    if (chess.isGameOver()) {
      next.status = 'ended';
      next.result = chess.isCheckmate() ? (chess.turn() === 'w' ? '0-1' : '1-0') : '1/2-1/2';
    }
  }
  // only one request wins: the row must still be as it was read
  const won = await row<{ id: number }>(db, 'UPDATE club_vote_games SET moves = ?, turn_ends = ?, status = ?, result = ? WHERE id = ? AND moves = ? AND turn_ends = ? AND status = \'playing\' RETURNING id', next.moves, next.turn_ends, next.status, next.result, v.id, v.moves, v.turn_ends);
  return won ? next : ((await row<Vote>(db, 'SELECT * FROM club_vote_games WHERE id = ?', v.id)) ?? v);
}
const parts = (uci: string) => ({ from: uci.slice(0, 2), to: uci.slice(2, 4), ...(uci[4] ? { promotion: uci[4] } : {}) });
const replay = (moves: string[]) => { const c = new Chess(); for (const m of moves) c.move(parts(m)); return c; };

export async function onRequestGet({ request, env }: Ctx): Promise<Response> {
  const sub = await readSession(request, env.SESSION_SECRET, undefined, env.DB);
  if (!sub) return reply({ error: 'unauthorized' }, 401);
  const q = new URL(request.url).searchParams;
  const me = Number(q.get('club')) || 0;
  const role = await roleIn(env.DB, me, sub);
  const home = await row<{ private: number }>(env.DB, 'SELECT private FROM clubs WHERE id = ?', me);
  if (!home) return reply({ error: 'gone' }, 404);
  // a private club's events are for its members
  if (!role && home.private) return reply({ error: 'forbidden' }, 403);
  const db = env.DB;
  const now = Date.now();

  if (q.has('match')) {
    const m = await row<Match>(db, 'SELECT * FROM club_matches WHERE id = ? AND (club_a = ? OR club_b = ?)', Number(q.get('match')), me, me);
    if (!m) return reply({ error: 'gone' }, 404);
    const res = await boards(db, m);
    const rival = m.club_a === me ? m.club_b : m.club_a;
    const signed = await rows<{ username: string; display_name: string; avatar: string; flair: string; club_id: number }>(db, `SELECT p.username AS username, p.display_name AS display_name, ${AVATAR}, e.club_id AS club_id FROM club_match_players e JOIN players p ON p.sub = e.sub WHERE e.match_id = ? LIMIT 100`, m.id);
    const opponent = await club(db, rival);
    // who plays for a private club is not shown to people outside this match's clubs
    const hide = !role && opponent.private === 1;
    return reply({
      match: { id: m.id, status: m.status, base: m.base, challenger: m.club_a === me, mine: res.score[me], theirs: res.score[rival], done: res.done },
      rival: opponent,
      joined: (await n(db, 'SELECT COUNT(*) AS n FROM club_match_players WHERE match_id = ? AND sub = ?', m.id, sub)) > 0,
      players: (hide ? signed.filter((p) => p.club_id === me) : signed).map((p) => ({ username: p.username, displayName: p.display_name, avatar: p.avatar, flair: p.flair, mine: p.club_id === me })),
      boards: (hide ? [] : res.list).map((b) => ({ board: b.board, gameId: b.game_id, mine: b.white_sub === sub || b.black_sub === sub, white: b.white ?? '', black: b.black ?? '', result: b.result ?? (b.live ? '' : 'void') })),
    });
  }

  if (q.has('arena')) {
    const a = await row<Arena>(db, 'SELECT * FROM club_arenas WHERE id = ? AND club_id = ?', Number(q.get('arena')), me);
    if (!a) return reply({ error: 'gone' }, 404);
    const games = await rows<{ white_sub: string | null; black_sub: string | null; result: string }>(db, 'SELECT g.white_sub AS white_sub, g.black_sub AS black_sub, g.result AS result FROM club_arena_games a JOIN games g ON g.id = a.game_id WHERE a.arena_id = ? LIMIT 2000', a.id);
    const table = new Map<string, { score: number; games: number }>();
    for (const g of games) {
      for (const [who, win] of [[g.white_sub, '1-0'], [g.black_sub, '0-1']] as const) {
        if (!who) continue;
        const t = table.get(who) ?? { score: 0, games: 0 };
        table.set(who, { score: t.score + (g.result === win ? 1 : g.result === '1/2-1/2' ? 0.5 : 0), games: t.games + 1 });
      }
    }
    const members = await rows<{ sub: string; username: string; display_name: string; avatar: string; flair: string }>(db, `SELECT m.sub AS sub, p.username AS username, p.display_name AS display_name, ${AVATAR} FROM club_members m JOIN players p ON p.sub = m.sub WHERE m.club_id = ? LIMIT 200`, me);
    return reply({
      arena: { id: a.id, base: a.base, inc: a.inc, startsAt: a.starts_at, endsAt: a.ends_at },
      standings: members.filter((m) => table.has(m.sub)).map((m) => ({ username: m.username, displayName: m.display_name, avatar: m.avatar, flair: m.flair, ...table.get(m.sub)! })).sort((x, y) => y.score - x.score || x.games - y.games),
    });
  }

  if (q.has('vote')) {
    let v = await row<Vote>(db, 'SELECT * FROM club_vote_games WHERE id = ? AND (club_a = ? OR club_b = ?)', Number(q.get('vote')), me, me);
    if (!v) return reply({ error: 'gone' }, 404);
    v = await settle(db, v, now);
    const moves = v.moves ? v.moves.split(' ') : [];
    const side = v.club_a === me ? 'w' : 'b';
    const myTurn = v.status === 'playing' && (moves.length % 2 === 0 ? 'w' : 'b') === side && role !== '';
    return reply({
      vote: { id: v.id, status: v.status, result: v.result, moves, hours: v.hours, turnEnds: v.turn_ends, side, myTurn, challenger: v.club_a === me },
      rival: await club(db, side === 'w' ? v.club_b : v.club_a),
      myVote: (await row<{ move: string }>(db, 'SELECT move FROM club_votes WHERE game_id = ? AND ply = ? AND sub = ?', v.id, moves.length, sub))?.move ?? '',
      // only your own side sees how it is voting
      tally: myTurn ? await rows<{ move: string; n: number }>(db, 'SELECT move, COUNT(*) AS n FROM club_votes WHERE game_id = ? AND ply = ? GROUP BY move ORDER BY n DESC, move LIMIT 8', v.id, moves.length) : [],
    });
  }

  const matches = [];
  for (const m of await rows<Match>(db, 'SELECT * FROM club_matches WHERE club_a = ? OR club_b = ? ORDER BY id DESC LIMIT 6', me, me)) {
    const res = m.status === 'playing' ? await boards(db, m) : null;
    const rival = m.club_a === me ? m.club_b : m.club_a;
    matches.push({ id: m.id, rival: await club(db, rival), status: res?.done ? 'done' : m.status, base: m.base, challenger: m.club_a === me, mine: res?.score[me] ?? 0, theirs: res?.score[rival] ?? 0 });
  }
  const votes = [];
  for (const v of await rows<Vote>(db, 'SELECT * FROM club_vote_games WHERE club_a = ? OR club_b = ? ORDER BY id DESC LIMIT 4', me, me)) {
    const s = await settle(db, v, now);
    votes.push({ id: s.id, rival: await club(db, s.club_a === me ? s.club_b : s.club_a), status: s.status, result: s.result, challenger: s.club_a === me, side: s.club_a === me ? 'w' : 'b' });
  }
  const arenas = await rows<Arena & { players: number }>(db, 'SELECT a.*, (SELECT COUNT(*) FROM club_arena_games g WHERE g.arena_id = a.id) AS players FROM club_arenas a WHERE a.club_id = ? ORDER BY a.starts_at DESC LIMIT 10', me);
  return reply({ matches, votes, arenas: arenas.map((a) => ({ id: a.id, base: a.base, inc: a.inc, startsAt: a.starts_at, endsAt: a.ends_at, games: a.players })) });
}

/** Seat every board of a match: the strongest sign-up of one club meets the strongest of the other, colours taking turns. */
async function start(env: Env, m: Match): Promise<boolean> {
  const db = env.DB;
  const speed = speedOf({ base: m.base, inc: 0 });
  const side = (c: number) => rows<{ sub: string; username: string; display_name: string; avatar: string; flair: string }>(db,
    `SELECT p.sub AS sub, p.username AS username, p.display_name AS display_name, ${AVATAR} FROM club_match_players e JOIN players p ON p.sub = e.sub
     JOIN club_members cm ON cm.sub = e.sub AND cm.club_id = e.club_id LEFT JOIN ratings r ON r.sub = e.sub AND r.speed = ? WHERE e.match_id = ? AND e.club_id = ? ORDER BY COALESCE(r.rating, 1500) DESC, p.username LIMIT ${MAX_BOARDS}`, speed, m.id, c);
  const [a, b] = [await side(m.club_a), await side(m.club_b)];
  const count = Math.min(a.length, b.length);
  if (!count || !env.LIVE) return false;
  if (!(await row(db, "UPDATE club_matches SET status = 'playing' WHERE id = ? AND status = 'open' RETURNING id", m.id))) return false;
  let made = 0;
  for (let i = 0; i < count; i++) {
    const aWhite = i % 2 === 0;
    const [w, bl] = aWhite ? [a[i], b[i]] : [b[i], a[i]];
    const seat = (p: typeof w) => ({ sub: p.sub, username: p.username, displayName: p.display_name, avatar: p.avatar, flair: p.flair });
    const id = Array.from(crypto.getRandomValues(new Uint8Array(12)), (x) => 'abcdefghijklmnopqrstuvwxyz0123456789'[x % 36]).join('');
    // the board is written down first: a game must never exist that the match does not know about
    try {
    await db.prepare('INSERT INTO club_match_games (match_id, board, game_id, white_club) VALUES (?, ?, ?, ?)').bind(m.id, i + 1, id, aWhite ? m.club_a : m.club_b).run();
    const res = await env.LIVE.fetch(`https://live/game/${id}/create`, {
      method: 'POST',
      headers: { 'x-sub': w.sub, 'x-username': w.username, 'x-name': encodeURIComponent(w.display_name), 'x-avatar': w.avatar, 'x-flair': w.flair },
      body: JSON.stringify({ id, base: m.base, inc: 0, side: 'w', rated: false, opponent: seat(bl) }),
    });
    if (!res.ok) throw new Error('create');
    made++;
    } catch {
      await db.prepare('DELETE FROM club_match_games WHERE game_id = ?').bind(id).run().catch(() => undefined);
    }
  }
  if (!made) await db.prepare("UPDATE club_matches SET status = 'open' WHERE id = ?").bind(m.id).run();
  return made > 0;
}

export async function onRequestPost({ request, env }: Ctx): Promise<Response> {
  if (!sameOrigin(request)) return reply({ error: 'origin' }, 403);
  const sub = await readSession(request, env.SESSION_SECRET, undefined, env.DB);
  if (!sub) return reply({ error: 'unauthorized' }, 401);
  let b: Record<string, unknown>;
  try {
    b = (await request.json()) as Record<string, unknown>;
  } catch {
    return reply({ error: 'invalid' }, 400);
  }
  if (!b || typeof b !== 'object') return reply({ error: 'invalid' }, 400);
  const db = env.DB;
  const me = Number(b.club) || 0;
  const role: Role = await roleIn(db, me, sub);
  if (!role) return reply({ error: 'forbidden' }, 403);
  const runs = atLeast(role, 'coordinator');
  const now = Date.now();
  const id = Number(b.id) || 0;
  const type = b.type === 'vote' ? 'vote' : 'match';
  const table = type === 'vote' ? 'club_vote_games' : 'club_matches';
  const run = (sql: string, ...v: (string | number)[]) => db.prepare(sql).bind(...v).run();

  if (b.action === 'challenge') {
    if (!runs) return reply({ error: 'forbidden' }, 403);
    const rival = Number(b.rival) || 0;
    const other = await row<{ id: number; name: string }>(db, 'SELECT id, name FROM clubs WHERE id = ?', rival);
    if (!other || rival === me) return reply({ error: 'notFound' }, 404);
    if ((await n(db, `SELECT COUNT(*) AS n FROM ${table} WHERE club_a = ? AND ${type === 'vote' ? "status <> 'ended'" : OPEN_MATCH}`, me)) >= MAX_OPEN) return reply({ error: 'limit' }, 429);
    if (type === 'vote') {
      const hours = b.hours === 72 ? 72 : 24;
      await run('INSERT INTO club_vote_games (club_a, club_b, hours, created_at) VALUES (?, ?, ?, ?)', me, rival, hours, now);
    } else {
      const base = DAILY.includes(Number(b.base)) ? Number(b.base) : DAILY[0];
      await run('INSERT INTO club_matches (club_a, club_b, base, created_at) VALUES (?, ?, ?, ?)', me, rival, base, now);
    }
    await announceEvent(db, rival, sub, `asked.${type}`);
    await logAction(db, me, sub, `challenge.${type}`);
    return reply({ ok: true });
  }

  if (b.action === 'accept' || b.action === 'decline') {
    const e = await row<{ club_a: number; club_b: number; status: string }>(db, `SELECT club_a, club_b, status FROM ${table} WHERE id = ?`, id);
    // a match still collecting sign-ups can be called off too
    const callOff = b.action === 'decline' && type === 'match' && e?.status === 'open';
    if (!e || (e.status !== 'asked' && !callOff)) return reply({ error: 'gone' }, 404);
    // the challenged club accepts; either side may call it off
    if (!runs || (b.action === 'accept' ? e.club_b !== me : e.club_a !== me && e.club_b !== me)) return reply({ error: 'forbidden' }, 403);
    if (b.action === 'decline') {
      if (type === 'match') await run('DELETE FROM club_match_players WHERE match_id = ?', id);
      await run(`DELETE FROM ${table} WHERE id = ?`, id);
    } else {
      if (type === 'vote') await run("UPDATE club_vote_games SET status = 'playing', turn_ends = hours * ? + ? WHERE id = ?", HOUR, now, id);
      else await run("UPDATE club_matches SET status = 'open' WHERE id = ?", id);
      await announceEvent(db, e.club_a, sub, `on.${type}`);
      await announceEvent(db, e.club_b, sub, `on.${type}`);
    }
    await logAction(db, me, sub, `${b.action}.${type}`);
    return reply({ ok: true });
  }

  if (b.action === 'signup' || b.action === 'withdraw' || b.action === 'start') {
    const m = await row<Match>(db, 'SELECT * FROM club_matches WHERE id = ? AND (club_a = ? OR club_b = ?)', id, me, me);
    if (!m || m.status !== 'open') return reply({ error: 'gone' }, 404);
    if (b.action === 'withdraw') await run('DELETE FROM club_match_players WHERE match_id = ? AND sub = ?', id, sub);
    else if (b.action === 'signup') await run('INSERT OR IGNORE INTO club_match_players (match_id, club_id, sub) VALUES (?, ?, ?)', id, me, sub);
    else {
      if (!runs) return reply({ error: 'forbidden' }, 403);
      if (!(await start(env, m))) return reply({ error: 'players' }, 409);
      await logAction(db, me, sub, 'start.match');
    }
    return reply({ ok: true });
  }

  if (b.action === 'arena') {
    if (!runs) return reply({ error: 'forbidden' }, 403);
    const starts = now + Math.max(0, Math.min(7 * 24 * 60, Math.round(Number(b.startsIn) || 0))) * 60_000;
    const minutes = Math.max(15, Math.min(180, Math.round(Number(b.minutes) || 30)));
    // live games only: the pairing has both players waiting at once
    if (!isAllowedTc(b.base, b.inc) || (b.base as number) >= 86400) return reply({ error: 'timeControl' }, 400);
    if ((await n(db, 'SELECT COUNT(*) AS n FROM club_arenas WHERE club_id = ? AND ends_at > ?', me, now)) >= MAX_OPEN) return reply({ error: 'limit' }, 429);
    await run('INSERT INTO club_arenas (club_id, base, inc, starts_at, ends_at) VALUES (?, ?, ?, ?, ?)', me, b.base as number, b.inc as number, starts, starts + minutes * 60_000);
    await announceEvent(db, me, sub, 'on.arena');
    await logAction(db, me, sub, 'start.arena');
    return reply({ ok: true });
  }

  if (b.action === 'vote' || b.action === 'resign') {
    let v = await row<Vote>(db, 'SELECT * FROM club_vote_games WHERE id = ? AND (club_a = ? OR club_b = ?)', id, me, me);
    if (!v) return reply({ error: 'gone' }, 404);
    v = await settle(db, v, now);
    if (v.status !== 'playing') return reply({ error: 'gone' }, 404);
    if (b.action === 'resign') {
      if (!runs) return reply({ error: 'forbidden' }, 403);
      await run("UPDATE club_vote_games SET status = 'ended', result = ? WHERE id = ? AND status = 'playing'", v.club_a === me ? '0-1' : '1-0', id);
      await logAction(db, me, sub, 'resign.vote');
      return reply({ ok: true });
    }
    const moves = v.moves ? v.moves.split(' ') : [];
    if ((moves.length % 2 === 0 ? v.club_a : v.club_b) !== me) return reply({ error: 'turn' }, 409);
    const move = typeof b.move === 'string' && /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(b.move) ? b.move : '';
    try {
      replay(moves).move(parts(move));
    } catch {
      return reply({ error: 'illegal' }, 400);
    }
    await run('INSERT INTO club_votes (game_id, ply, sub, move) VALUES (?, ?, ?, ?) ON CONFLICT(game_id, ply, sub) DO UPDATE SET move = excluded.move', id, moves.length, sub, move);
    return reply({ ok: true });
  }
  return reply({ error: 'invalid' }, 400);
}
