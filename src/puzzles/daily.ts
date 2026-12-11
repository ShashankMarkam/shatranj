import type { PuzzleItem } from './store';

/** A stable number from a date string, so the same day gives the same puzzle on every device. */
export function dayHash(date: string): number {
  let h = 2166136261;
  for (let i = 0; i < date.length; i++) {
    h ^= date.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Today's puzzle: one pick from the level's pool, the same for everyone that day. */
export function pickDaily(pool: readonly PuzzleItem[], date: string): PuzzleItem | null {
  if (!pool.length) return null;
  const sorted = [...pool].sort((a, b) => a.id.localeCompare(b.id));
  return sorted[dayHash(date) % sorted.length];
}
