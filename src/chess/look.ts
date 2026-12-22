import { Chess } from 'chess.js';

export interface Look {
  /** What the other side could capture right now if it were their move. */
  threats: { from: string; piece: string; to: string; target: string }[];
  checks: string[];
  captures: string[];
  /** The same checks and captures with their squares, so the board can draw them. */
  checkMoves: { san: string; from: string; to: string }[];
  captureMoves: { san: string; from: string; to: string }[];
  inCheck: boolean;
}

/** The first two of Sheru's three questions, answered from the position: what do they threaten, and what are my checks and captures. */
export function lookFirst(fen: string): Look {
  const me = new Chess(fen);
  const moves = me.moves({ verbose: true });
  const parts = fen.split(' ');
  parts[1] = parts[1] === 'w' ? 'b' : 'w';
  parts[3] = '-';
  // shortcut: the other side's captures are read from the same board with the turn flipped; if our king is in check that board is not strictly legal, so we skip the king as a target
  const them = new Chess(parts.join(' '), { skipValidation: true });
  return {
    threats: them.moves({ verbose: true }).filter((m) => m.captured && m.captured !== 'k').map((m) => ({ from: m.from, piece: m.piece, to: m.to, target: m.captured as string })),
    checks: moves.filter((m) => /[+#]/.test(m.san)).map((m) => m.san),
    captures: moves.filter((m) => m.captured).map((m) => m.san),
    checkMoves: moves.filter((m) => /[+#]/.test(m.san)).map((m) => ({ san: m.san, from: m.from, to: m.to })),
    captureMoves: moves.filter((m) => m.captured).map((m) => ({ san: m.san, from: m.from, to: m.to })),
    inCheck: me.inCheck(),
  };
}

/** The first time a unit's first lesson opens on a make-a-move exercise, Sheru runs the routine himself, once. */
export function shouldAutoLook(lessonId: string, first: { type: string } | undefined): boolean {
  if (!/-01$/.test(lessonId) || !first || (first.type !== 'makeMove' && first.type !== 'whichIsBetter')) return false;
  const key = `look-seen:${lessonId}`;
  if (localStorage.getItem(key)) return false;
  localStorage.setItem(key, '1');
  return true;
}
