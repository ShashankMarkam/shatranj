import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../progress/db';
import { PUZZLE_BANDS } from './levels';

export const START_RATING = 1000;

/** Chance of solving a puzzle of rating `p` at rating `r` (the Elo formula). */
export const expected = (r: number, p: number) => 1 / (1 + 10 ** ((p - r) / 400));

/** New rating after one puzzle. Moves faster for your first 30 puzzles, then settles. */
export function nextRating(r: number, p: number, solved: boolean, games: number): { rating: number; delta: number } {
  const delta = Math.round((games < 30 ? 40 : 20) * ((solved ? 1 : 0) - expected(r, p)));
  const rating = Math.max(100, r + delta);
  return { rating, delta: rating - r };
}

/** Where a new player starts: the rating they set themselves, else the middle of their placement level's puzzle band. */
export function startRating(level: number | null, self?: number): number {
  if (self) return Math.max(100, self);
  const band = level ? PUZZLE_BANDS[level - 1] : undefined;
  if (!band) return START_RATING;
  const lo = Math.max(band[0], 400); // Lichess puzzles start near 400
  return Math.round((lo + Math.min(band[1], lo + 300)) / 2);
}

export interface PuzzleStats {
  rating: number;
  /** Newest last, up to 10: true = solved first try. */
  recent: boolean[];
  /** Solved first try in a row, counting back from the newest. */
  streak: number;
}

let lastStats: PuzzleStats | undefined; // shown at once when the next page opens, then refreshed

/** Your puzzle rating, streak and last ten results, kept up to date as you play. */
export function usePuzzleStats(): PuzzleStats | undefined {
  return useLiveQuery(async () => {
    const rows = await db.puzzleLog.orderBy('at').reverse().filter(r=>!r.review && (!r.outcome || r.outcome==='clean' || r.outcome==='missed')).limit(200).toArray();
    const rated = rows.find((r) => r.ratingAfter != null);
    const set = rated ? undefined : await db.settings.get('main');
    let streak = 0;
    for (const r of rows) {
      if (!r.correct) break;
      streak++;
    }
    return lastStats = { rating: rated?.ratingAfter ?? startRating(set?.startLevel ?? null, set?.selfRating), recent: rows.slice(0, 10).reverse().map((r) => r.correct), streak };
  }, [], lastStats);
}

/** Record one finished puzzle: updates the rating and returns the change. */
export async function rateAttempt(puzzleRating: number, solved: boolean): Promise<{ rating: number; delta: number }> {
  const rated = await db.puzzleLog.filter((r) => r.ratingAfter != null).toArray();
  const last = rated.sort((x, y) => x.at.localeCompare(y.at) || (x.seq ?? 0) - (y.seq ?? 0)).at(-1);
  const set = last ? undefined : await db.settings.get('main');
  return nextRating(last?.ratingAfter ?? startRating(set?.startLevel ?? null, set?.selfRating), puzzleRating, solved, rated.length);
}
