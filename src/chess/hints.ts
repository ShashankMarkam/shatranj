import { Chess } from 'chess.js';
import type { Exercise } from './exercise/types';
import { parseUci } from './moves';

export interface HintStage { key: string; params?: Record<string, string> }

/**
 * Hints from general to specific. 1: the lesson's own idea (when it has one). Then, for
 * make-a-move exercises, which piece to move and finally where it goes. Hints never touch
 * puzzles: their line moves on, so a fixed first move would be stale at the second ply.
 */
export function hintStages(ex: Exercise): HintStage[] {
  const out: HintStage[] = ex.hintKey ? [{ key: ex.hintKey }] : [];
  if (ex.type === 'makeMove' && ex.correct.length === 1) {
    const { from, to } = parseUci(ex.correct[0]);
    const piece = new Chess(ex.fen).get(from as never)?.type;
    if (piece) out.push({ key: 'hint.piece', params: { piece, from } }, { key: 'hint.square', params: { to } });
  }
  return out;
}
