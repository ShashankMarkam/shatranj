import type { Goal } from './drills';

/** Moves you must make without losing the position, for a "hold the draw" drill. */
export const HOLD_MOVES = 15;
/** Moves you must stay winning, from a position out of your own game. */
export const KEEP_MOVES = 10;
/** Your side's evaluation (centipawns) at or below which a win has slipped away. */
export const SLIPPED_WIN = 150;
/** Your side's evaluation at or below which a drawn position is lost. Low on purpose: the engine alone thinks badly of many
 *  dead draws (the wrong bishop, a rook against a bishop), so without the tablebase only a clear loss ends the drill. */
export const SLIPPED_DRAW = -900;
/** Your side's evaluation at or above which a fresh promotion, or a bare enemy king, counts as won. */
export const PROMOTED_WIN = 400;

export type Ended = 'mateByYou' | 'mateAgainst' | 'draw' | null;
export type Why = 'checkmated' | 'drawn' | 'slipped';
export interface Step {
  goal: Goal;
  ended: Ended;
  /** Your move just promoted a pawn. */
  promoted: boolean;
  /** The other side has only its king left. */
  bare: boolean;
  /** Did your move keep what the position was worth? null when the tablebase cannot say; then the engine's evaluation decides. */
  kept: boolean | null;
  /** Engine's evaluation from your side after its search; null before that, or when the game just ended. */
  youCp: number | null;
  /** Moves you have made so far. */
  youMoves: number;
}
export type Verdict = { done: 'won' } | { done: 'lost'; why: Why } | null;

const slipped: Verdict = { done: 'lost', why: 'slipped' };

/** Decide whether a drill is won, lost or goes on. */
export function judge({ goal, ended, promoted, bare, kept, youCp, youMoves }: Step): Verdict {
  if (ended === 'mateByYou') return { done: 'won' };
  if (ended === 'mateAgainst') return { done: 'lost', why: 'checkmated' };
  if (ended === 'draw') return goal === 'draw' ? { done: 'won' } : { done: 'lost', why: 'drawn' };
  if (kept === false) return slipped;
  if (kept === null) {
    if (youCp === null) return null;
    if (youCp <= (goal === 'draw' ? SLIPPED_DRAW : SLIPPED_WIN)) return slipped;
  }
  if (goal === 'draw') return youMoves >= HOLD_MOVES ? { done: 'won' } : null;
  if (goal === 'keep') return youMoves >= KEEP_MOVES ? { done: 'won' } : null;
  const sure = kept === true || youCp! >= PROMOTED_WIN;
  return sure && ((promoted && goal !== 'mate') || (bare && goal === 'win')) ? { done: 'won' } : null;
}
