import type { Move } from 'chess.js';
import { Chess } from 'chess.js';
import { lookFirst } from './look';
import { playUci } from './moves';

const VALUE: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 99 };

export type Did = 'mate' | 'promote' | 'capture' | 'check' | 'castle' | 'develop' | 'centre' | 'plain';
export interface Seen {
  did: Did;
  piece: string;
  square: string;
  /** What was taken. */
  taken?: string;
  /** Something of the other side this move now attacks and could win: loose, or worth more than the attacker. */
  threat?: { target: string; square: string };
}

/** What one move did, in facts Sheru can put into words. Null when the move is not legal. */
export function seeMove(fen: string, uci: string): Seen | null {
  const c = new Chess(fen);
  const m = playUci(c, uci) as Move | null;
  if (!m) return null;
  const home = m.color === 'w' ? '1' : '8';
  const did: Did = c.isCheckmate() ? 'mate'
    : m.promotion ? 'promote'
    : m.captured ? 'capture'
    : c.inCheck() ? 'check'
    : /[kq]/.test(m.flags) ? 'castle'
    : (m.piece === 'n' || m.piece === 'b') && m.from[1] === home ? 'develop'
    : m.piece === 'p' && /^[de][45]$/.test(m.to) ? 'centre'
    : 'plain';
  let threat: Seen['threat'];
  if (!c.inCheck() && !c.isGameOver()) {
    const best = lookFirst(c.fen()).threats
      .filter((x) => x.from === m.to && (VALUE[x.target] > VALUE[x.piece] || !c.isAttacked(x.to as Move['to'], m.color === 'w' ? 'b' : 'w')))
      .sort((x, y) => VALUE[y.target] - VALUE[x.target])[0];
    if (best && best.target !== 'p') threat = { target: best.target, square: best.to };
  }
  return { did, piece: m.promotion ?? m.piece, square: m.to, taken: m.captured, threat };
}
