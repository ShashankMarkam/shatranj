import { scoreToCp, winPercent, type Score } from './score';

export type MoveClass = 'top' | 'good' | 'inaccuracy' | 'mistake' | 'blunder';

/** Standard annotation symbols (not any site's badges): top is unmarked-positive, slips are ?!, ? and ??. */
export const CLASS_SYMBOL: Record<MoveClass, string> = { top: '✓', good: '', inaccuracy: '?!', mistake: '?', blunder: '??' };

/** Win-chance (percent) the mover gave away. Evals are White's point of view; `mover` played the move. */
export function winLoss(before: Score, after: Score, mover: 'w' | 'b'): number {
  const wb = winPercent(scoreToCp(before));
  const wa = winPercent(scoreToCp(after));
  return Math.max(0, mover === 'w' ? wb - wa : wa - wb);
}

/** Thresholds follow Lichess's published win-chance deltas (5 / 10 / 15 points). */
export function classify(loss: number, playedBest: boolean): MoveClass {
  if (loss >= 15) return 'blunder';
  if (loss >= 10) return 'mistake';
  if (loss >= 5) return 'inaccuracy';
  return playedBest ? 'top' : 'good';
}

/** Per-move accuracy from win-chance loss (Lichess's public formula). */
export function moveAccuracy(loss: number): number {
  return Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * loss) - 3.1669));
}

export function averageAccuracy(losses: number[]): number | null {
  if (!losses.length) return null;
  return losses.reduce((s, l) => s + moveAccuracy(l), 0) / losses.length;
}
