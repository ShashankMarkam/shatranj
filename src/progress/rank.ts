/** Your rank comes from the XP you have earned: Pyada, Ghoda, Haathi, Oont, Wazir, Raja. */
export const RANKS = ['pyada', 'ghoda', 'haathi', 'oont', 'wazir', 'raja'] as const;
export const RANK_XP = [0, 300, 1000, 2500, 5000, 10000];

export function rankOf(xp: number): { index: number; pct: number } {
  let index = RANK_XP.length - 1;
  while (index > 0 && xp < RANK_XP[index]) index--;
  const next = RANK_XP[index + 1];
  return { index, pct: next === undefined ? 100 : Math.round(((xp - RANK_XP[index]) / (next - RANK_XP[index])) * 100) };
}
