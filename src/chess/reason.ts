import { Chess, type PieceSymbol, type Square } from 'chess.js';
import { VALUE, looseAfter } from './nudge';
import { readImbalances, type Finding } from './imbalances';
import { playUci } from './moves';

export interface Reason {
  /** i18n key under `reason.` */
  key: 'mate' | 'hang' | 'winPiece' | 'fork' | 'pin' | 'check' | 'gains' | 'generic';
  params: Record<string, string>;
  /** For 'gains': what the better move would have given you, as a position reading. */
  extra?: Finding;
}

/** The other side's pieces that the piece on `to` attacks. `c` is the position just after it moved there. */
function attacked(c: Chess, to: Square) {
  const me = c.turn() === 'w' ? 'b' : 'w';
  return c.board().flat().flatMap((p) => (p && p.color !== me && c.attackers(p.square, me).includes(to) ? [p] : []));
}

/** Two or more things worth taking at once, from a square where the attacker cannot simply be taken. */
function forks(c: Chess, to: Square): boolean {
  const mine = c.get(to)!.type;
  if (c.moves({ verbose: true }).some((m) => m.to === to)) return false;
  const worth = attacked(c, to).filter((p) => p.type === 'k' || VALUE[p.type] > VALUE[mine] || (p.type !== 'p' && !c.isAttacked(p.square, p.color)));
  return worth.length > 1;
}

/** The piece that `to` now holds in front of its king, if there is one. */
function pins(c: Chess, to: Square): PieceSymbol | null {
  if (!'brq'.includes(c.get(to)!.type) || c.inCheck()) return null;
  const me = c.turn() === 'w' ? 'b' : 'w';
  const king = c.findPiece({ type: 'k', color: c.turn() })[0];
  for (const p of attacked(c, to)) {
    if (p.type === 'p') continue;
    const d = new Chess(c.fen());
    d.remove(p.square);
    if (d.attackers(king, me).includes(to)) return p.type;
  }
  return null;
}

/** The puzzle theme that trains what was missed here, when the reason is one we can prove. */
export const THEME_OF: Partial<Record<Reason['key'], string>> = { mate: 'mateIn1', hang: 'hangingPiece', winPiece: 'hangingPiece', fork: 'fork', pin: 'pin' };

/**
 * A plain-words guess at why `played` was worse than `best` here. It is a rule of thumb, not the engine's own
 * reasoning, so the screen words it as "looks like".
 */
export function reasonFor(fen: string, played: string, best: string): Reason {
  const bestMove = playUci(new Chess(fen), best);
  const bestSan = bestMove?.san ?? best;
  const c = new Chess(fen);
  playUci(c, best);
  if (c.isCheckmate()) return { key: 'mate', params: { san: bestSan } };
  const loose = looseAfter(fen, played);
  if (loose) return { key: 'hang', params: { piece: loose.piece, square: loose.square, attacker: loose.attacker } };
  if (bestMove) {
    if (bestMove.captured && bestMove.captured !== 'p') return { key: 'winPiece', params: { san: bestSan, piece: bestMove.captured } };
    if (forks(c, bestMove.to)) return { key: 'fork', params: { san: bestSan } };
    const pinned = pins(c, bestMove.to);
    if (pinned) return { key: 'pin', params: { san: bestSan, piece: pinned } };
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
