import { freshOnly, type PuzzleItem } from './store';

export const MODES = ['storm', 'rush', 'survival', 'streak'] as const;
export type Mode = (typeof MODES)[number];
export const STORM_SECONDS = 180;
export const STORM_PENALTY = 10;
/** Seconds on the clock (0: no clock) and how many misses end the run (0: none does). */
export const RULES: Record<Mode, { seconds: number; strikes: number }> = {
  storm: { seconds: STORM_SECONDS, strikes: 0 },
  rush: { seconds: 300, strikes: 3 },
  survival: { seconds: 0, strikes: 3 },
  streak: { seconds: 0, strikes: 1 },
};

// Combo counts that earn extra time, as on Lichess Storm; after 30, every 10 more adds 10 seconds.
const COMBO_STEPS: [number, number][] = [[5, 3], [12, 5], [20, 7], [30, 10]];
export function comboBonus(combo: number): number {
  const hit = COMBO_STEPS.find(([n]) => n === combo);
  if (hit) return hit[1];
  return combo > 30 && combo % 10 === 0 ? 10 : 0;
}

/** Every puzzle in the pool, easiest first from about 300 below `rating`, shuffled inside runs of 8 so repeats differ. */
export function runOrder(pool: Record<number, PuzzleItem[]>, rating: number, rand: () => number = Math.random): PuzzleItem[] {
  const all = freshOnly(Object.values(pool).flat(), new Set()).sort((a, b) => a.rating - b.rating || a.id.localeCompare(b.id));
  const from = Math.max(0, all.findIndex((p) => p.rating >= rating - 300));
  const ordered = [...all.slice(from), ...all.slice(0, from)];
  for (let i = 0; i < ordered.length; i += 8) {
    const chunk = ordered.slice(i, i + 8);
    for (let j = chunk.length - 1; j > 0; j--) {
      const k = Math.floor(rand() * (j + 1));
      [chunk[j], chunk[k]] = [chunk[k], chunk[j]];
    }
    ordered.splice(i, chunk.length, ...chunk);
  }
  return ordered;
}

/** A repeatable random stream from a number, so two players racing one seed get the same puzzles in the same order. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const KEY = 'shatranj-mode-best';
export function loadBest(): Record<Mode, number> {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Record<Mode, number>>;
    return { storm: Number(v.storm) || 0, streak: Number(v.streak) || 0, rush: Number(v.rush) || 0, survival: Number(v.survival) || 0 };
  } catch {
    return { storm: 0, streak: 0, rush: 0, survival: 0 };
  }
}
/** Saves the score if it beats the old best; returns true when it did. */
export function saveBest(mode: Mode, score: number): boolean {
  const best = loadBest();
  if (score <= best[mode]) return false;
  try { localStorage.setItem(KEY, JSON.stringify({ ...best, [mode]: score })); } catch { /* storage full or blocked: the score just isn't kept */ }
  return true;
}
