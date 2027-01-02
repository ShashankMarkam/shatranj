import { freshOnly, loadTheme, type PuzzleItem } from './store';

export interface CustomSet { themes: string[]; from: number; to: number; missed: boolean }
export const RATINGS = [400, 800, 1000, 1200, 1400, 1600, 1800, 2000, 2400, 3200] as const;
const KEY = 'shatranj-custom-puzzles';
const DEFAULT: CustomSet = { themes: ['fork'], from: 800, to: 1600, missed: false };

export function loadCustom(): CustomSet {
  try { return { ...DEFAULT, ...(JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<CustomSet>) }; } catch { return DEFAULT; }
}
export const saveCustom = (s: CustomSet): void => localStorage.setItem(KEY, JSON.stringify(s));

/** Ten puzzles from the chosen themes and ratings, unsolved ones first, served easiest first. */
export function pickCustom(pool: PuzzleItem[], set: CustomSet, solved: Set<string>, missed: Set<string>, rand: () => number = Math.random, size = 10): PuzzleItem[] {
  const unique = [...new Map(pool.map((p) => [p.id, p])).values()];
  const fit = (set.missed ? unique : freshOnly(unique, solved)).filter((p) => p.rating >= set.from && p.rating <= set.to && (!set.missed || missed.has(p.id)));
  const shuffled = fit.map((p) => ({ p, k: (solved.has(p.id) ? 1 : 0) + rand() })).sort((a, b) => a.k - b.k).slice(0, size);
  return shuffled.map((x) => x.p).sort((a, b) => a.rating - b.rating);
}

export const loadPool = async (themes: string[]): Promise<PuzzleItem[]> => (await Promise.all(themes.map(loadTheme))).flat();
