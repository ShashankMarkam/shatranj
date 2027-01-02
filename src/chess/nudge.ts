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
 * It plays out the captures on that one square only: a quick sanity check, not a search.
 */
export function looseAfter(fen: string, uci: string): Loose | null {
  const c = new Chess(fen);
  if (!playUci(c, uci) || c.isGameOver() || c.inCheck()) return null;
  return worstCapture(c);
}

/** What the side to move can still win by taking on `square`, each side free to stop capturing. */
export function exchange(c: Chess, square: string): number {
  let best = 0;
  for (const m of c.moves({ verbose: true })) {
    if (m.to !== square || !m.captured) continue;
    const after = new Chess(c.fen());
    after.move({ from: m.from, to: m.to, promotion: m.promotion });
    best = Math.max(best, VALUE[m.captured] - exchange(after, square));
  }
  return best;
}

/** The most the side to move can win by starting one capture, counting the recaptures on that square. */
export function worstCapture(c: Chess): Loose | null {
  let worst: Loose | null = null;
  for (const m of c.moves({ verbose: true })) {
    if (!m.captured || m.captured === 'k') continue;
    const after = new Chess(c.fen());
    after.move({ from: m.from, to: m.to, promotion: m.promotion });
    const gain = VALUE[m.captured] - exchange(after, m.to);
    if (gain >= 1 && (!worst || gain > worst.gain)) worst = { piece: m.captured, square: m.to, attacker: m.piece, gain };
  }
  return worst;
}
