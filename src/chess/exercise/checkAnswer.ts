import { Chess } from 'chess.js';
import { playUci } from '../moves';
import type {
  MakeMoveExercise,
  PuzzleExercise,
  Square,
  TapSquareExercise,
  Uci,
  WhichIsBetterExercise,
} from './types';

export type MoveVerdict = 'right' | 'wrong' | 'illegal';

export interface TapVerdict {
  correct: boolean;
  right: Square[]; // tapped and in targets
  missing: Square[]; // in targets, not tapped
  extra: Square[]; // tapped, not in targets
}

/** tapSquare: right only if the tapped set equals `targets` exactly. */
export function checkTapSquare(ex: Pick<TapSquareExercise, 'targets'>, tapped: Iterable<Square>): TapVerdict {
  const t = new Set(tapped);
  const targets = new Set(ex.targets);
  const right = [...t].filter((s) => targets.has(s));
  const missing = [...targets].filter((s) => !t.has(s));
  const extra = [...t].filter((s) => !targets.has(s));
  return { correct: missing.length === 0 && extra.length === 0, right, missing, extra };
}

const norm = (uci: Uci) => uci.trim().toLowerCase();

/** makeMove: an illegal move is not a try; a legal move is right if it is in `correct`. */
export function checkMakeMove(ex: Pick<MakeMoveExercise, 'fen' | 'correct'>, uci: Uci): MoveVerdict {
  const c = new Chess(ex.fen);
  if (!playUci(c, norm(uci))) return 'illegal';
  return ex.correct.map(norm).includes(norm(uci)) ? 'right' : 'wrong';
}

/**
 * puzzle: check the player's move at `ply` (0, 2, 4, …) given the position before it.
 * With acceptAltMates, any mating move on the last ply counts.
 */
export function checkPuzzleMove(
  ex: Pick<PuzzleExercise, 'line' | 'acceptAltMates'>,
  ply: number,
  fenBefore: string,
  uci: Uci,
): MoveVerdict {
  const c = new Chess(fenBefore);
  if (!playUci(c, norm(uci))) return 'illegal';
  if (norm(uci) === norm(ex.line[ply] ?? '')) return 'right';
  const isLast = ply === ex.line.length - 1;
  if (isLast && ex.acceptAltMates && c.isCheckmate()) return 'right';
  return 'wrong';
}

/** True when the puzzle is finished after the player's move at `ply`. */
export function puzzleDone(ex: Pick<PuzzleExercise, 'line'>, ply: number): boolean {
  return ply >= ex.line.length - 1;
}

export function checkWhichIsBetter(ex: Pick<WhichIsBetterExercise, 'correctIndex'>, chosen: number): boolean {
  return chosen === ex.correctIndex;
}
