import { Chess } from 'chess.js';

const ORDER = ['k', 'q', 'r', 'b', 'n', 'p'];

/** Reads a typed move such as "Nf3", "e4", "O-O", "nf3" or "e2e4" in this position. Returns the move as UCI, or null if it is not legal. */
export function parseTyped(fen: string, text: string): string | null {
  const s = text.trim().replace(/[+#!?]+$/, '');
  if (!s) return null;
  const tryMove = (m: string) => {
    try {
      const game = new Chess(fen);
      const mv = /^[a-h][1-8][a-h][1-8][qrbn]?$/i.test(m)
        ? game.move({ from: m.slice(0, 2).toLowerCase(), to: m.slice(2, 4).toLowerCase(), promotion: m[4]?.toLowerCase() })
        : game.move(m);
      return mv.from + mv.to + (mv.promotion ?? '');
    } catch {
      return null;
    }
  };
  // A lower-case piece letter ("nf3") is a common slip; try it as the piece after the typed form fails.
  return tryMove(s) ?? (/^[nbrqk][a-h1-8x]/.test(s) ? tryMove(s[0].toUpperCase() + s.slice(1)) : null);
}

/** Every piece on the board by side, king first, for reading the board aloud. */
export function piecesBySide(fen: string): Record<'w' | 'b', { type: string; square: string }[]> {
  const out: Record<'w' | 'b', { type: string; square: string }[]> = { w: [], b: [] };
  new Chess(fen).board().forEach((rank, r) => rank.forEach((p, f) => {
    if (p) out[p.color].push({ type: p.type, square: 'abcdefgh'[f] + (8 - r) });
  }));
  for (const c of ['w', 'b'] as const) out[c].sort((a, b) => ORDER.indexOf(a.type) - ORDER.indexOf(b.type) || a.square.localeCompare(b.square));
  return out;
}
