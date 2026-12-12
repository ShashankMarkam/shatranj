import { Chess, type Move } from 'chess.js';
import type { Square, Uci } from './exercise/types';

export function toUci(m: Pick<Move, 'from' | 'to' | 'promotion'>): Uci {
  return m.from + m.to + (m.promotion ?? '');
}

export function parseUci(uci: Uci): { from: Square; to: Square; promotion?: string } {
  return { from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci.length > 4 ? uci[4] : undefined };
}

/** Play a UCI move on a Chess instance. Returns the move, or null if it is illegal. */
export function playUci(chess: Chess, uci: Uci): Move | null {
  if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci)) return null;
  try {
    return chess.move(parseUci(uci));
  } catch {
    return null;
  }
}

/** FEN after a UCI move, or null if illegal. */
export function fenAfter(fen: string, uci: Uci): string | null {
  const c = new Chess(fen);
  return playUci(c, uci) ? c.fen() : null;
}

/** Legal destination squares of the piece on `from`. */
export function legalTargets(fen: string, from: Square): Square[] {
  const c = new Chess(fen);
  return [...new Set(c.moves({ square: from as never, verbose: true }).map((m) => m.to))];
}

/** True if a move from→to needs a promotion choice. */
export function needsPromotion(fen: string, from: Square, to: Square): boolean {
  const c = new Chess(fen);
  return c.moves({ square: from as never, verbose: true }).some((m) => m.to === to && !!m.promotion);
}

/** SAN for a UCI move in a position (English letters, as in move lists). */
export function sanOf(fen: string, uci: Uci): string {
  const c = new Chess(fen);
  return playUci(c, uci)?.san ?? uci;
}

export function isMate(fen: string): boolean {
  return new Chess(fen).isCheckmate();
}

/** Board orientation for an exercise: the player (side to move at the start) sits at the bottom. */
export function orientationFor(fen: string): 'white' | 'black' {
  return sideToMove(fen) === 'w' ? 'white' : 'black';
}

export function sideToMove(fen: string): 'w' | 'b' {
  return fen.split(' ')[1] === 'b' ? 'b' : 'w';
}

/** What kind of sound a position change deserves: null unless `after` is exactly one legal move from `before`. */
export function moveKind(before: string, after: string): 'move' | 'capture' | 'check' | 'end' | null {
  const board = (f: string) => f.split(' ').slice(0, 2).join(' ');
  const c = new Chess(before);
  for (const m of c.moves({ verbose: true })) {
    c.move(m);
    const hit = board(c.fen()) === board(after);
    const mate = c.isCheckmate();
    const check = c.isCheck();
    c.undo();
    if (hit) return mate ? 'end' : check ? 'check' : m.captured ? 'capture' : 'move';
  }
  return null;
}
