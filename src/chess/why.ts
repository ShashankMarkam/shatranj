import { Chess } from 'chess.js';
import { playUci } from './moves';

/** A position-specific reason a move was wrong; the i18n key is `why.<kind>`. */
export interface Why {
  kind: 'notCheck' | 'checkNotMate' | 'noCapture' | 'hanging';
  piece?: string; // piece type of the moved piece, e.g. 'n'
  attacker?: string; // piece type that can take it
  square?: string;
}

export function whyWrong(fen: string, uci: string, goal?: 'specific' | 'mateInOne' | 'capture'): Why | null {
  const c = new Chess(fen);
  const m = playUci(c, uci);
  if (!m) return null;
  if (goal === 'mateInOne' && !c.isCheckmate()) return { kind: c.inCheck() ? 'checkNotMate' : 'notCheck' };
  if (goal === 'capture' && !m.captured) return { kind: 'noCapture' };
  const take = c.moves({ verbose: true }).find((x) => x.to === m.to && x.captured);
  if (take && !c.isGameOver()) return { kind: 'hanging', piece: m.piece, attacker: take.piece, square: m.to };
  return null;
}
