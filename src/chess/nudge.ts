import { Chess, type PieceSymbol } from 'chess.js';
import { playUci } from './moves';

export const VALUE: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

export interface Loose {
  /** Your piece that can be taken for free, or for a bad trade. */
  piece: PieceSymbol;
  square: string;
  /** The enemy piece that takes it. */
  attacker: PieceSymbol;
  /** Points you would lose after any recapture. */
  gain: number;
}

/**
 * After you play `uci`, can the other side win material at once? Returns the worst case, or null.
 * It counts one capture and one recapture only: a quick sanity check, not a search.
 */
export function looseAfter(fen: string, uci: string): Loose | null {
  const c = new Chess(fen);
  if (!playUci(c, uci) || c.isGameOver() || c.inCheck()) return null;
  return worstCapture(c);
}

/** The most the side to move can win with one capture, counting one recapture. */
export function worstCapture(c: Chess): Loose | null {
  let worst: Loose | null = null;
  for (const m of c.moves({ verbose: true })) {
    if (!m.captured || m.captured === 'k') continue;
    const after = new Chess(c.fen());
    after.move({ from: m.from, to: m.to, promotion: m.promotion });
    const recapture = after.moves({ verbose: true }).some((r) => r.to === m.to && r.captured);
    const gain = VALUE[m.captured] - (recapture ? VALUE[m.piece] : 0);
    if (gain >= 1 && (!worst || gain > worst.gain)) worst = { piece: m.captured, square: m.to, attacker: m.piece, gain };
  }
  return worst;
}
