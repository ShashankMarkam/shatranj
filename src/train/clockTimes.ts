/** Seconds each of your own moves took, from the seconds for every ply (White's first). */
export function youTimes(all: number[], you: 'w' | 'b'): number[] {
  return all.filter((_, i) => i % 2 === (you === 'w' ? 0 : 1));
}

/** The two moves in a row that took the most time together: where the clock went. */
export function slowestPair(mine: number[]): { at: number; seconds: number } | null {
  let best: { at: number; seconds: number } | null = null;
  for (let i = 0; i + 1 < mine.length; i++) {
    const seconds = Math.round(mine[i] + mine[i + 1]);
    if (!best || seconds > best.seconds) best = { at: i, seconds };
  }
  return best && best.seconds >= 10 ? best : null;
}
