/** Rating band of each puzzle level (1-10). Disjoint, so a puzzle belongs to exactly one level.
 *  Must match LEVEL_BANDS in scripts/import-puzzles.mjs (a test checks it against index.json). */
export const PUZZLE_BANDS: readonly [number, number][] = [
  [0, 599], [600, 799], [800, 1199], [1200, 1449], [1450, 1699],
  [1700, 1899], [1900, 2099], [2100, 2299], [2300, 2499], [2500, 9999],
];
export const PUZZLE_LEVELS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

export function puzzleLevelOf(rating: number): number {
  const i = PUZZLE_BANDS.findIndex(([a, b]) => rating >= a && rating <= b);
  return i + 1;
}
