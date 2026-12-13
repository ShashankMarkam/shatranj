import { Chess } from 'chess.js';
import { looseAfter } from './nudge';
import { playUci } from './moves';

export interface Reason {
  /** i18n key under `reason.` */
  key: 'hang' | 'winPiece' | 'mate' | 'check' | 'generic';
  params: Record<string, string>;
}

/**
 * A plain-words guess at why `played` was worse than `best` here. It is a rule of thumb, not the engine's own
 * reasoning, so the screen words it as "looks like".
 */
export function reasonFor(fen: string, played: string, best: string): Reason {
  const bestMove = playUci(new Chess(fen), best);
  const bestSan = bestMove?.san ?? best;
  const loose = looseAfter(fen, played);
  if (loose) return { key: 'hang', params: { piece: loose.piece, square: loose.square, attacker: loose.attacker } };
  if (bestMove) {
    const c = new Chess(fen);
    playUci(c, best);
    if (c.isCheckmate()) return { key: 'mate', params: { san: bestSan } };
    if (bestMove.captured && bestMove.captured !== 'p') return { key: 'winPiece', params: { san: bestSan, piece: bestMove.captured } };
    if (c.inCheck()) return { key: 'check', params: { san: bestSan } };
  }
  return { key: 'generic', params: { san: bestSan } };
}
