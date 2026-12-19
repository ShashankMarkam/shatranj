import { Chess } from 'chess.js';
import { parseTyped } from '../chess/typed';
import { playUci } from '../chess/moves';
import type { PuzzleItem } from '../puzzles/store';

/** How many plies of the puzzle line you must name: your move, their reply, your next move. */
export const LINE_PLIES = 3;

/** Reads a typed line such as "Nc7+ Kd8 Nxa8" (move numbers allowed) from `fen`. Stops at the first move that is not legal. */
export function readLine(fen: string, typed: string): string[] {
  const out: string[] = [];
  const game = new Chess(fen);
  for (const raw of typed.split(/\s+/)) {
    const tok = raw.replace(/^\d+\.+/, '');
    if (!tok) continue;
    const uci = parseTyped(game.fen(), tok);
    if (!uci || !playUci(game, uci)) break;
    out.push(uci);
  }
  return out;
}

/** True when the typed line matches the first plies of the puzzle's own line. */
export function lineIsRight(fen: string, typed: string, solution: string[]): boolean {
  const need = Math.min(LINE_PLIES, solution.length);
  const got = readLine(fen, typed);
  return got.length >= need && solution.slice(0, need).every((u, i) => got[i] === u);
}

/** UCI moves from `fen` as one line of SAN, for showing the answer. */
export function lineSan(fen: string, ucis: string[]): string {
  const game = new Chess(fen);
  const out: string[] = [];
  for (const u of ucis) {
    const m = playUci(game, u);
    if (!m) break;
    out.push(m.san);
  }
  return out.join(' ');
}

/** A puzzle with a line long enough to calculate, near `rating`. */
export function pickCalc(pool: Record<number, PuzzleItem[]>, rating: number, rand: () => number = Math.random): PuzzleItem | undefined {
  const all = Object.values(pool).flat().filter((p) => p.solution.length >= LINE_PLIES);
  const near = all.filter((p) => Math.abs(p.rating - rating) <= 250);
  const from = near.length ? near : all;
  return from[Math.floor(rand() * from.length)];
}
