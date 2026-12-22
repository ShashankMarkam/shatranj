import { Chess } from 'chess.js';
import type { GameRow } from '../progress/db';

export interface MoveTally { white: number; draw: number; black: number }

/** Your own games that began with these moves (SAN), counted by the move played next. */
export function tallyNext(games: Pick<GameRow, 'moves' | 'result'>[], path: string[]): Map<string, MoveTally> {
  const out = new Map<string, MoveTally>();
  for (const g of games) {
    const next = g.moves[path.length];
    if (!next || path.some((m, i) => g.moves[i] !== m)) continue;
    const row = out.get(next) ?? { white: 0, draw: 0, black: 0 };
    row[g.result === '1-0' ? 'white' : g.result === '0-1' ? 'black' : 'draw']++;
    out.set(next, row);
  }
  return out;
}

/** SAN of a UCI move in this position, or null when it is not legal. */
export function sanAt(fen: string, uci: string): string | null {
  try { return new Chess(fen).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] ?? 'q' }).san; } catch { return null; }
}

/** UCI of a SAN move in this position, or null when it is not legal. */
export function uciOf(fen: string, san: string): string | null {
  try { const m = new Chess(fen).move(san); return m.from + m.to + (m.promotion ?? ''); } catch { return null; }
}
