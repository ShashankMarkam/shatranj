import type { Goal } from './drills';

/** Moves you must make without losing the position, for a "hold the draw" drill. */
export const HOLD_MOVES = 25;
/** Your side's evaluation (centipawns) at or below which a win has slipped away. */
export const SLIPPED_WIN = 150;
/** Your side's evaluation at or below which a drawn position is lost. */
export const SLIPPED_DRAW = -300;
/** Your side's evaluation at or above which a fresh promotion counts as won. */
export const PROMOTED_WIN = 400;

export type Ended = 'mateByYou' | 'mateAgainst' | 'draw' | null;
export type Why = 'checkmated' | 'drawn' | 'slipped';
export interface Step {
  goal: Goal;
  ended: Ended;
  /** Your move just promoted a pawn. */
  promoted: boolean;
  /** Engine's evaluation from your side after its search; null when the game just ended. */
  youCp: number | null;
  /** Moves you have made so far. */
  youMoves: number;
}
export type Verdict = { done: 'won' } | { done: 'lost'; why: Why } | null;

/** Decide whether a drill is won, lost or goes on. */
export function judge(s: Step): Verdict {
  if (s.ended === 'mateByYou') return { done: 'won' };
  if (s.ended === 'mateAgainst') return { done: 'lost', why: 'checkmated' };
  if (s.ended === 'draw') return s.goal === 'draw' ? { done: 'won' } : { done: 'lost', why: 'drawn' };
  if (s.youCp === null) return null;
  if (s.goal === 'draw') {
    if (s.youCp <= SLIPPED_DRAW) return { done: 'lost', why: 'slipped' };
    return s.youMoves >= HOLD_MOVES ? { done: 'won' } : null;
  }
  if (s.goal === 'promote' && s.promoted && s.youCp >= PROMOTED_WIN) return { done: 'won' };
  return s.youCp <= SLIPPED_WIN ? { done: 'lost', why: 'slipped' } : null;
}
