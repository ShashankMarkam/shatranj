import { checkStamps } from '../stamps/award';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../progress/db';
import { START_RATING, expected } from '../puzzles/rating';

export type RatingMode = 'puzzle' | 'bots' | 'bullet' | 'blitz' | 'rapid' | 'classical' | 'daily';
export interface Point { at: string; rating: number }

/** Log one online rating after a rated game. `key` is unique per game, so replays never double up. */
export async function logRating(mode: string, key: string, rating: number): Promise<void> {
  await db.ratingLog.put({ key, mode, at: new Date().toISOString(), rating });
  void checkStamps();
}

/** Elo estimate from your bot games alone: starts at 800 and moves by the bot's rating. Stays on this device. */
export function botSeries(games: { at: string; botRating: number; result: string; you: 'w' | 'b' }[]): Point[] {
  let r = 800;
  return [...games].sort((a, b) => a.at.localeCompare(b.at)).map((g) => {
    const score = g.result === '1/2-1/2' ? 0.5 : (g.result === '1-0') === (g.you === 'w') ? 1 : 0;
    r = Math.round(r + 32 * (score - expected(r, g.botRating)));
    return { at: g.at, rating: r };
  });
}

/** The graph points for one mode, oldest first. */
export function useSeries(mode: RatingMode): Point[] | undefined {
  return useLiveQuery(async () => {
    if (mode === 'puzzle') {
      const rows = await db.puzzleLog.orderBy('seq').toArray();
      const pts = rows.filter((r) => r.ratingAfter != null).map((r) => ({ at: r.at, rating: r.ratingAfter as number }));
      return pts.length ? [{ at: pts[0].at, rating: START_RATING }, ...pts] : pts;
    }
    if (mode === 'bots') return botSeries(await db.games.toArray());
    return (await db.ratingLog.where('mode').equals(mode).sortBy('at')).map((r) => ({ at: r.at, rating: r.rating }));
  }, [mode]);
}
