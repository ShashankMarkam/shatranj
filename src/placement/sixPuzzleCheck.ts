import type { PuzzleItem } from '../puzzles/store';

export const SIX = 6;

/** Placement pool: level (1-10) to its placement puzzles, already in a stable shuffled order. */
export type PlacementPool = Record<number, PuzzleItem[]>;

/** Six distinct puzzles from the mapped level's band. Level 1 needs no check. */
export function pickSix(pool: PlacementPool, mappedLevel: number): PuzzleItem[] {
  const seen = new Set<string>();
  const out: PuzzleItem[] = [];
  for (const p of pool[mappedLevel] ?? []) {
    if (seen.has(p.id)) continue;
    seen.add(p.id);
    out.push(p);
    if (out.length === SIX) break;
  }
  return out;
}

/** 5-6 right keep the level, 3-4 drop one, 0-2 drop two. Never below 1. */
export function levelAfterSix(mappedLevel: number, right: number): number {
  const drop = right >= 5 ? 0 : right >= 3 ? 1 : 2;
  return Math.max(1, mappedLevel - drop);
}
