import { Chess } from 'chess.js';

export const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export interface Loaded { start: string; moves: string[] }

/** A FEN (six fields) or a PGN. Returns null when it is neither. */
export function parseInput(raw: string): Loaded | null {
  const text = raw.trim();
  if (!text) return null;
  if (/^[1-8pnbrqkPNBRQK/]+ [wb] /.test(text)) {
    try {
      return { start: new Chess(text).fen(), moves: [] };
    } catch {
      return null;
    }
  }
  try {
    const c = new Chess();
    c.loadPgn(text);
    const moves = c.history({ verbose: true }).map((m) => m.from + m.to + (m.promotion ?? ''));
    return { start: c.getHeaders().FEN ?? START, moves };
  } catch {
    return null;
  }
}
