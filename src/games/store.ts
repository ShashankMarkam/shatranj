import { checkStamps } from '../stamps/award';
import { Chess } from 'chess.js';
import { db, type GameRow } from '../progress/db';
import { playUci } from '../chess/moves';

/** Games kept on this device. Older ones are dropped as new ones arrive. */
export const KEEP_GAMES = 100;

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

/** Save a finished bot game on this device only (CLAUDE.md rule 7). Games with fewer than 2 moves are not worth keeping. */
export async function saveGame(g: Omit<GameRow, 'id' | 'at'>): Promise<void> {
  if (g.moves.length < 2) return;
  try {
    await db.games.add({ ...g, at: new Date().toISOString() });
    const extra = (await db.games.count()) - KEEP_GAMES;
    if (extra > 0) await db.games.bulkDelete(await db.games.orderBy('at').limit(extra).primaryKeys());
    void checkStamps();
  } catch {
    /* history is a nicety; never block the game */
  }
}
