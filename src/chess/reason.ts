import { Chess } from 'chess.js';
import { looseAfter } from './nudge';
import { readImbalances, type Finding } from './imbalances';
import { playUci } from './moves';

export interface Reason {
  /** i18n key under `reason.` */
  key: 'hang' | 'winPiece' | 'mate' | 'check' | 'gains' | 'generic';
  params: Record<string, string>;
  /** For 'gains': what the better move would have given you, as a position reading. */
  extra?: Finding;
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
    // the same reading Look first uses: something the better move gives you that the played move does not
    const mover = fen.split(' ')[1];
    const after = new Chess(fen);
    const had = playUci(after, played) ? readImbalances(after.fen()).filter((f) => f.side === mover) : [];
    const gained = readImbalances(c.fen()).find((f) => f.side === mover && !had.some((h) => h.id === f.id && h.key === f.key));
    if (gained) return { key: 'gains', params: { san: bestSan }, extra: gained };
  }
  return { key: 'generic', params: { san: bestSan } };
}
