import { Chess, type Move } from 'chess.js';
import { playUci } from '../chess/moves';
import { worstCapture } from '../chess/nudge';
import { seeMove } from '../chess/comment';
import { netGain } from '../chess/reason';

export interface Point {
  key: 'mate' | 'wins' | 'trade' | 'sacrifice' | 'escapes' | 'guards' | 'check' | 'threat' | 'castle' | 'develop' | 'centre' | 'quiet' | 'takes' | 'evades' | 'safe';
  piece?: string;
  square?: string;
}

/** What the other side could take from you if it were their turn now. Null when you are in check. */
export function danger(fen: string): { piece: string; square: string; attacker: string } | null {
  const c = new Chess(fen);
  if (c.inCheck()) return null;
  const part = fen.split(' ');
  part[1] = part[1] === 'w' ? 'b' : 'w';
  part[3] = '-';
  try { return worstCapture(new Chess(part.join(' '))); } catch { return null; }
}

/** What a move gets you, in facts read off the board, the most important first. At most two. */
export function pointOf(fen: string, uci: string): Point[] {
  const seen = seeMove(fen, uci);
  const c = new Chess(fen);
  const m = playUci(c, uci) as Move | null;
  if (!seen || !m) return [];
  if (seen.did === 'mate') return [{ key: 'mate' }];
  const out: Point[] = [];
  if (m.captured) {
    const gain = netGain(c, m);
    out.push({ key: gain >= 1 ? 'wins' : gain > -1 ? 'trade' : 'sacrifice', piece: m.captured });
  }
  const before = danger(fen);
  if (before) {
    const left = worstCapture(c); // a move that gives check may still be answered by taking the piece
    if (before.square === m.from && left?.square !== m.to) out.push({ key: 'escapes', piece: before.piece });
    else if (before.square !== m.from && left?.square !== before.square) out.push({ key: 'guards', piece: before.piece, square: before.square });
  }
  if (c.inCheck()) out.push({ key: 'check' });
  if (seen.threat) out.push({ key: 'threat', piece: seen.threat.target, square: seen.threat.square });
  if (seen.did === 'castle' || seen.did === 'develop' || seen.did === 'centre') out.push({ key: seen.did });
  return out.length ? out.slice(0, 2) : [{ key: 'quiet' }];
}

/** What made a wrong move look right, as a fact read off the board: what it does, else that it got you out of check or
 *  left nothing to take at once. Null when there is no such fact; it never guesses at what you were thinking. */
export function lureOf(fen: string, uci: string): Point | null {
  const point = pointOf(fen, uci)[0];
  if (!point) return null;
  if (point.key === 'wins' || point.key === 'trade' || point.key === 'sacrifice') return { key: 'takes', piece: point.piece }; // on a wrong move, no word on how well it went
  if (point.key !== 'quiet') return point;
  const c = new Chess(fen);
  if (c.inCheck()) return { key: 'evades' };
  playUci(c, uci);
  return worstCapture(c) ? null : { key: 'safe' };
}

export interface Refuted { key: 'mate' | 'takes' | 'check' | 'reply'; reply: string; piece?: string }

/** Why a move you tried does not work: what their best answer to it does. Says nothing about the right move. */
export function refute(fen: string, uci: string, reply: string | undefined): Refuted | null {
  const c = new Chess(fen);
  if (!reply || !playUci(c, uci)) return null;
  const r = playUci(c, reply) as Move | null;
  if (!r) return null;
  if (c.isCheckmate()) return { key: 'mate', reply: r.san };
  if (r.captured) return { key: 'takes', reply: r.san, piece: r.captured };
  return { key: c.inCheck() ? 'check' : 'reply', reply: r.san };
}
