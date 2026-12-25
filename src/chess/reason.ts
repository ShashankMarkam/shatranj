import { Chess, type Move, type PieceSymbol, type Square } from 'chess.js';
import { VALUE, looseAfter } from './nudge';
import { readImbalances, type Finding } from './imbalances';
import { playUci } from './moves';

export interface Reason {
  /** i18n key under `reason.` */
  key: 'mate' | 'mateLine' | 'allowsMate' | 'allowsFork' | 'hang' | 'winPiece' | 'fork' | 'pin' | 'check' | 'gains' | 'generic';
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
  if (c.moves({ verbose: true }).some((m) => m.to === to)) return null; // a piece that can simply be taken pins nothing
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
export const THEME_OF: Partial<Record<Reason['key'], string>> = { mate: 'mateIn1', mateLine: 'mateIn2', hang: 'hangingPiece', winPiece: 'hangingPiece', allowsFork: 'fork', fork: 'fork', pin: 'pin' };

/** The name of the mistake as a label. A lost pawn is not called a piece. */
export const momentKey = (key: string, piece?: string): string => (key === 'hang' && piece === 'p' ? 'hangPawn' : key);

/** What the capture `m`, already played on `c`, wins at once after one recapture. */
export const netGain = (c: Chess, m: Move): number => (m.captured ? VALUE[m.captured] - (c.moves({ verbose: true }).some((r) => r.to === m.to && r.captured) ? VALUE[m.piece] : 0) : 0);

/** Your piece the other side now takes for a gain: their real reply when the engine gave one, else the best single capture. */
function lost(fen: string, played: string, reply?: string): { piece: PieceSymbol; square: string; attacker: PieceSymbol } | null {
  const c = new Chess(fen);
  const mine = playUci(c, played);
  if (!mine) return null;
  const took = mine.captured ? VALUE[mine.captured] : 0; // an even trade is not a piece left hanging
  if (reply) {
    const r = playUci(c, reply);
    return r?.captured && netGain(c, r) > took ? { piece: r.captured, square: r.to, attacker: r.piece } : null;
  }
  const loose = looseAfter(fen, played);
  return loose && loose.gain > took ? loose : null;
}

/**
 * A plain-words guess at why `played` was worse than `best` here. It is a rule of thumb, not the engine's own
 * reasoning, so the screen words it as "looks like".
 */
export function reasonFor(fen: string, played: string, best: string, reply?: string, forced?: boolean): Reason {
  const bestMove = playUci(new Chess(fen), best);
  const bestSan = bestMove?.san ?? best;
  const c = new Chess(fen);
  playUci(c, best);
  if (c.isCheckmate()) return { key: 'mate', params: { san: bestSan } };
  const after = new Chess(fen);
  const mine = playUci(after, played);
  const answer = reply ? playUci(after, reply) : null;
  if (answer && after.isCheckmate()) return { key: 'allowsMate', params: { san: bestSan, reply: answer.san } };
  if (forced) return { key: 'mateLine', params: { san: bestSan } };
  // what their reply does even after the better move is not the played move's fault
  const also = new Chess(fen);
  playUci(also, best);
  const sameAfterBest = reply ? playUci(also, reply) : null;
  if (answer && forks(after, answer.to) && !(sameAfterBest && forks(also, sameAfterBest.to))) return { key: 'allowsFork', params: { san: bestSan, reply: answer.san } };
  const loose = lost(fen, played, reply);
  if (loose && !(sameAfterBest?.captured && sameAfterBest.to === loose.square && netGain(also, sameAfterBest) > 0)) return { key: 'hang', params: { piece: loose.piece, square: loose.square, attacker: loose.attacker } };
  if (bestMove) {
    if (bestMove.captured && bestMove.captured !== 'p' && netGain(c, bestMove) > (mine?.captured ? VALUE[mine.captured] : 0)) return { key: 'winPiece', params: { san: bestSan, piece: bestMove.captured } };
    if (forks(c, bestMove.to)) return { key: 'fork', params: { san: bestSan } };
    const pinned = pins(c, bestMove.to);
    if (pinned) return { key: 'pin', params: { san: bestSan, piece: pinned } };
    if (c.inCheck()) return { key: 'check', params: { san: bestSan } };
    // the same reading Look first uses: something the better move gives you that the played move does not
    const mover = fen.split(' ')[1];
    const instead = new Chess(fen);
    const had = playUci(instead, played) ? readImbalances(instead.fen()).filter((f) => f.side === mover) : [];
    const gained = readImbalances(c.fen()).find((f) => f.side === mover && !had.some((h) => h.id === f.id && h.key === f.key));
    if (gained) return { key: 'gains', params: { san: bestSan }, extra: gained };
  }
  return { key: 'generic', params: { san: bestSan } };
}
