/** Best scores for the small drills, kept on this device. */
const key = (k: string) => `shala-best-${k}`;

export function loadBest(k: string): number {
  try { return Number(localStorage.getItem(key(k))) || 0; } catch { return 0; }
}

/** Saves `n` when it beats the old best; returns true for a new best. */
export function saveBest(k: string, n: number): boolean {
  try {
    if (n > loadBest(k)) { localStorage.setItem(key(k), String(n)); return true; }
  } catch { /* storage blocked: the score just is not kept */ }
  return false;
}
