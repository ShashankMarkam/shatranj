import { Chess, type Move } from 'chess.js';
import { MOVE_STRS } from './tables';

// The input planes and move indices below follow lc0's encoder.cc for INPUT_CLASSICAL_112_PLANE (GPL-3.0). All boards are drawn from the side
// to move's point of view: ranks are flipped when Black is to move, files never are.

const PIECE_PLANE: Record<string, number> = { p: 0, n: 1, b: 2, r: 3, q: 4, k: 5 };
export const MOVE_INDEX: ReadonlyMap<string, number> = new Map(MOVE_STRS.map((m, i) => [m, i]));

const key = (fen: string) => fen.split(' ').slice(0, 4).join(' ');

/**
 * Build the 112 planes (112 x 64 numbers) for the last position of `history`, which holds every position of the game, oldest first.
 * `fromStart` says the game began at the standard start: older slots then stay empty; after a custom start they repeat the first position.
 */
export function encodePlanes(history: string[], fromStart: boolean): Float32Array {
  const planes = new Float32Array(112 * 64);
  const now = history[history.length - 1];
  const [, side, castling, , halfmove] = now.split(' ');
  const black = side === 'b';
  for (let i = 0; i < 8; i++) {
    const at = history.length - 1 - i;
    if (at < 0 && fromStart) break;
    const fen = history[Math.max(0, at)];
    const rows = fen.split(' ')[0].split('/');
    for (let r = 0; r < 8; r++) { // rows[0] is rank 8
      let file = 0;
      for (const ch of rows[r]) {
        if (ch >= '1' && ch <= '8') { file += Number(ch); continue; }
        const rank = 7 - r;
        const sq = (black ? 7 - rank : rank) * 8 + file;
        const mine = (ch === ch.toUpperCase()) === !black;
        planes[(i * 13 + (mine ? 0 : 6) + PIECE_PLANE[ch.toLowerCase()]) * 64 + sq] = 1;
        file++;
      }
    }
    if (at >= 0 && history.slice(0, at).some((h) => key(h) === key(fen))) planes.fill(1, (i * 13 + 12) * 64, (i * 13 + 13) * 64);
  }
  const fill = (plane: number, v: number) => planes.fill(v, plane * 64, plane * 64 + 64);
  const has = (c: string) => castling.includes(c);
  if (has(black ? 'q' : 'Q')) fill(104, 1);
  if (has(black ? 'k' : 'K')) fill(105, 1);
  if (has(black ? 'Q' : 'q')) fill(106, 1);
  if (has(black ? 'K' : 'k')) fill(107, 1);
  if (black) fill(108, 1);
  fill(109, Number(halfmove));
  fill(111, 1);
  return planes;
}

const flipRanks = (s: string) => s.replace(/[1-8]/g, (d) => String(9 - Number(d)));

/**
 * How the legal moves of a position are named in the network's move list. Found by running the real networks: castling is the king
 * "taking" its own rook (e1h1, e1a1; the e1g1 cell stays near zero), and a queen promotion carries a q (a7a8q). Other promotions are left out.
 */
export function moveNames(fen: string): { uci: string; index: number }[] {
  const chess = new Chess(fen);
  const black = chess.turn() === 'b';
  const out: { uci: string; index: number }[] = [];
  for (const m of chess.moves({ verbose: true }) as Move[]) {
    if (m.promotion && m.promotion !== 'q') continue; // a rare move, not worth a bot's time
    let to: string = m.to;
    if (m.isKingsideCastle()) to = `h${m.to[1]}`;
    if (m.isQueensideCastle()) to = `a${m.to[1]}`;
    const name = `${m.from}${to}${m.promotion ?? ''}`;
    const index = MOVE_INDEX.get(black ? flipRanks(name) : name);
    if (index !== undefined) out.push({ uci: m.from + m.to + (m.promotion ?? ''), index });
  }
  return out;
}
