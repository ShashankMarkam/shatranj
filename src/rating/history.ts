import { checkStamps } from '../stamps/award';
import { db } from '../progress/db';
import { START_RATING, expected } from '../puzzles/rating';

export type RatingMode = 'puzzle' | 'bots' | 'bullet' | 'blitz' | 'rapid' | 'classical' | 'daily';
export interface Point { at: string; rating: number }

/** Log one online rating after a rated game. `key` is unique per game, so replays never double up. */
export async function logRating(mode: string, key: string, rating: number): Promise<void> {
  await db.ratingLog.put({ key, mode, at: new Date().toISOString(), rating });
  void checkStamps();
}

/** Bot games, oldest first, each with an Elo estimate before and after it: starts at 800 and moves by the bot's rating. Stays on this device. */
export function ratedBots<T extends { at: string; botRating: number; result: string; you: 'w' | 'b'; assisted?: boolean }>(games: T[]): (T & { from: number; to: number })[] {
  let r = 800;
  return [...games].sort((a, b) => a.at.localeCompare(b.at)).map((g) => {
    const score = g.result === '1/2-1/2' ? 0.5 : (g.result === '1-0') === (g.you === 'w') ? 1 : 0;
    const from = r;
    if (!g.assisted) r = Math.round(r + 32 * (score - expected(r, g.botRating)));
    return { ...g, from, to: r };
  });
}

/** Graph points from games that carry a rating, oldest first. It starts with the rating before the first one. */
export function gamePoints(games: { at: string; from?: number; to?: number }[]): Point[] {
  const rated = games.filter((g) => g.to !== undefined).sort((a, b) => a.at.localeCompare(b.at));
  return rated.length ? [{ at: rated[0].at, rating: rated[0].from as number }, ...rated.map((g) => ({ at: g.at, rating: g.to as number }))] : [];
}

/** Graph points from the puzzle log, oldest first. */
export function puzzlePoints(log: { at: string; ratingAfter?: number; delta?: number }[]): Point[] {
  const pts = log.flatMap((r) => (r.ratingAfter === undefined ? [] : [{ at: r.at, rating: r.ratingAfter, delta: r.delta }]));
  return pts.length ? [{ at: pts[0].at, rating: pts[0].delta === undefined ? START_RATING : pts[0].rating - pts[0].delta }, ...pts.map(({ at, rating }) => ({ at, rating }))] : [];
}
