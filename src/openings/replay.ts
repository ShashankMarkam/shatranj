import { Chess } from 'chess.js';

export interface Replay {
  /** fens[k] is the position after k plies; fens[0] is the start. */
  fens: string[];
  /** sans[k] is the move that leads to fens[k+1]. */
  sans: string[];
}

export function replay(uci: string[]): Replay {
  const c = new Chess();
  const fens = [c.fen()];
  const sans: string[] = [];
  for (const m of uci) {
    const mv = c.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] });
    if (!mv) break;
    sans.push(mv.san);
    fens.push(c.fen());
  }
  return { fens, sans };
}

/** "1. e4 c5 2. Nf3" from a list of SAN moves. */
export function moveText(sans: string[]): string {
  return sans.map((s, i) => (i % 2 === 0 ? `${i / 2 + 1}. ${s}` : s)).join(' ');
}
