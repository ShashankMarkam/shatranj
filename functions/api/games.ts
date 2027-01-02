// GET /api/games -> your daily games that are still being played, newest move first, with whose move it is.
// GET /api/games?past=<cursor> -> your finished games, oldest first, 50 at a time. Start with an empty cursor and pass back `cursor`
//   until `more` is false. The last page also lists `gone`: games whose other player has deleted their account.
import { readSession, reply, type AuthEnv, type D1Like } from '../_lib/auth';
import type { RatingChange } from '../../src/live/game';

export const PAGE = 50;

interface Row {
  seq: number; id: string; white_sub: string | null; white_username: string; black_username: string; white_name: string; black_name: string;
  tc_base: number; tc_inc: number; result: string; reason: string; pgn: string; ended_at: number; rated: number; rating_change: string | null;
}

async function past(db: D1Like, sub: string, cursor: string): Promise<Response> {
  // In the order games reached the archive, not the order they ended: a late save must not fall behind the cursor.
  // An old-style cursor starts over once. shortcut: rowid is stable while the table is never rebuilt.
  const after = cursor.startsWith('r') ? Number(cursor.slice(1)) || 0 : 0;
  const rows = (
    await db
      .prepare(
        `SELECT rowid AS seq, id, white_sub, white_username, black_username, white_name, black_name, tc_base, tc_inc, result, reason, pgn, ended_at, rated, rating_change
         FROM games WHERE (white_sub = ? OR black_sub = ?) AND rowid > ? ORDER BY rowid LIMIT ?`,
      )
      .bind(sub, sub, after, PAGE)
      .all<Row>()
  ).results;
  const more = rows.length === PAGE;
  const last = rows[rows.length - 1];
  const gone = more ? [] : (
    await db.prepare("SELECT id FROM games WHERE (white_sub = ? AND black_username = 'deleted') OR (black_sub = ? AND white_username = 'deleted')").bind(sub, sub).all<{ id: string }>()
  ).results.map((r) => r.id);
  return reply({
    more,
    cursor: last ? `r${last.seq}` : cursor,
    gone,
    games: rows.map((r) => {
      const white = r.white_sub === sub;
      const change = r.rating_change ? (JSON.parse(r.rating_change) as RatingChange) : null;
      return {
        id: r.id, you: white ? 'w' : 'b', opponent: white ? r.black_username : r.white_username, name: white ? r.black_name : r.white_name,
        base: r.tc_base, inc: r.tc_inc, result: r.result, reason: r.reason, pgn: r.pgn, at: r.ended_at, rated: r.rated === 1,
        mine: change && (white ? change.w : change.b), theirs: change && (white ? change.b : change.w),
      };
    }),
  });
}

export async function onRequestGet({ request, env }: { request: Request; env: AuthEnv }): Promise<Response> {
  const sub = await readSession(request, env.SESSION_SECRET, undefined, env.DB);
  if (!sub) return reply({ error: 'unauthorized' }, 401);
  const cursor = new URL(request.url).searchParams.get('past');
  if (cursor !== null) return past(env.DB, sub, cursor);
  const rows = (
    await env.DB.prepare('SELECT id, white, white_name, black_name, tc_base, turn FROM live_games WHERE white = ? OR black = ? ORDER BY updated_at DESC LIMIT 30')
      .bind(sub, sub)
      .all<{ id: string; white: string; white_name: string; black_name: string; tc_base: number; turn: string }>()
  ).results;
  return reply({
    games: rows.map((r) => {
      const white = r.white === sub;
      return { id: r.id, opponent: white ? r.black_name : r.white_name, yourMove: (r.turn === 'w') === white, days: Math.round(r.tc_base / 86400) };
    }),
  });
}
