import type { PuzzleItem } from '../puzzles/store';
import type { PlacementPool } from './sixPuzzleCheck';

export const TEN = 10;
export const START_LEVEL = 3;

/** Staircase: right goes one level up (max 10), wrong one level down (min 1). */
export function nextLevel(level: number, right: boolean): number {
  return Math.min(10, Math.max(1, level + (right ? 1 : -1)));
}

/** Floor of the average level of the last 4 puzzles answered, clamped to 1-10. */
export function resultLevel(levelsAnswered: number[]): number {
  const last = levelsAnswered.slice(-4);
  if (last.length === 0) return 1;
  const avg = last.reduce((a, b) => a + b, 0) / last.length;
  return Math.min(10, Math.max(1, Math.floor(avg)));
}

/** First puzzle at this level that has not been used. Falls back to any level's unused puzzle. */
export function pickAt(pool: PlacementPool, level: number, used: Set<string>): PuzzleItem | null {
  const fresh = (pool[level] ?? []).find((p) => !used.has(p.id));
  if (fresh) return fresh;
  for (let d = 1; d <= 9; d++) {
    for (const l of [level - d, level + d]) {
      const p = (pool[l] ?? []).find((q) => !used.has(q.id));
      if (p) return p;
    }
  }
  return null;
}

/** Runs a scripted list of answers through the staircase and returns the levels the puzzles were asked at. */
export function runStaircase(answers: boolean[]): number[] {
  const asked: number[] = [];
  let level = START_LEVEL;
  for (const right of answers) {
    asked.push(level);
    level = nextLevel(level, right);
  }
  return asked;
}
