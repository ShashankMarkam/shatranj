import { checkStamps } from '../stamps/award';
import { Chess } from 'chess.js';
import { db, type GameRow } from '../progress/db';
import { playUci } from '../chess/moves';

/** Games kept on this device. Older ones are dropped as new ones arrive. */
export const KEEP_GAMES = 1000;

export type Outcome = 'won' | 'lost' | 'drew';

export function outcomeOf(g: Pick<GameRow, 'you' | 'result'>): Outcome {
  if (g.result === '1/2-1/2') return 'drew';
  return (g.result === '1-0') === (g.you === 'w') ? 'won' : 'lost';
}

/** The board part of the final position, for the thumbnail. */
export function finalBoard(moves: string[]): string {
  const c = new Chess();
  for (const u of moves) if (!playUci(c, u)) break;
  return c.fen().split(' ')[0];
}

/** The games as one PGN file's text, ready for any chess program. */
export function toPgn<T extends Omit<GameRow, 'id'>>(games: T[], you: string, nameOf: (g: T) => string): string {
  return games.map((g) => {
    const c = new Chess();
    c.header('Site', 'Shatranj', 'Date', g.at.slice(0, 10).replaceAll('-', '.'), 'White', g.you === 'w' ? you : nameOf(g), 'Black', g.you === 'b' ? you : nameOf(g), 'Result', g.result);
    for (const u of g.moves) if (!playUci(c, u)) break;
    return c.pgn();
  }).join('\n\n');
}

/** Save a finished bot game on this device only (CLAUDE.md rule 7). Games with fewer than 2 moves are not worth keeping. */
export async function saveGame(g: Omit<GameRow, 'id' | 'at'>): Promise<number | undefined> {
  if (g.moves.length < 2) return;
  try {
    const id = await db.games.add({ ...g, at: new Date().toISOString() });
    // starred games are never dropped
    const extra = (await db.games.count()) - KEEP_GAMES;
    if (extra > 0) await db.games.bulkDelete(await db.games.orderBy('at').filter((x) => !x.fav).limit(extra).primaryKeys());
    void checkStamps();
    return id;
  } catch {
    /* history is a nicety; never block the game */
  }
}
