// What a position with seven men or fewer is really worth. Lichess's endgame tablebase knows every one of them and lets any page ask.

import type { Goal } from './drills';

/** For the side to move: 1 wins, 0 draws, -1 loses. The fifty-move rule counts. */
export type Worth = 1 | 0 | -1;
export interface Known {
  worth: Worth;
  /** Moves to mate with best play, when it is known. */
  mateIn?: number;
  /** Every legal move with what it is worth to the side that plays it, best first. */
  moves: { uci: string; san: string; worth: Worth }[];
}

const HOST = 'https://tablebase.lichess.ovh/standard';
const WAIT_MS = 2500;
const WORTH: Record<string, Worth> = { win: 1, 'syzygy-win': 1, 'maybe-win': 1, 'cursed-win': 0, draw: 0, 'blessed-loss': 0, 'maybe-loss': -1, 'syzygy-loss': -1, loss: -1 };

export const menOf = (fen: string): number => fen.split(' ')[0].replace(/[^a-z]/gi, '').length;

export interface Raw { category: string; dtm?: number | null; moves: { uci: string; san: string; category: string }[] }
/** The answer in our words, or null when any part of it is unknown. */
export function read(d: Raw): Known | null {
  const worth = WORTH[d.category];
  const moves = d.moves.map((m) => ({ uci: m.uci, san: m.san, worth: (0 - WORTH[m.category]) as Worth })); // a move is listed by what it leaves the other side
  if (worth === undefined || moves.some((m) => Number.isNaN(m.worth))) return null;
  return { worth, ...(d.dtm && { mateIn: Math.ceil(Math.abs(d.dtm) / 2) }), moves };
}

const asked = new Map<string, Promise<Known | null>>();
/** null when nobody can say for sure: too many men, offline, or no answer in time. Then the engine has to judge. */
export function known(fen: string): Promise<Known | null> {
  if (menOf(fen) > 7) return Promise.resolve(null);
  let p = asked.get(fen);
  if (!p) {
    p = fetch(`${HOST}?fen=${fen.replace(/ /g, '_')}`, { signal: AbortSignal.timeout(WAIT_MS) })
      .then(async (r) => (r.ok ? read((await r.json()) as Raw) : null)).catch(() => null);
    asked.set(fen, p);
    void p.then((k) => { if (!k) asked.delete(fen); }); // ask again next time
  }
  return p;
}

/** The moves good enough for the goal, best first: any that do not lose when a draw is wanted, else only the winning ones. */
export const keepers = (k: Known, goal: Goal): Known['moves'] => k.moves.filter((m) => m.worth >= (goal === 'draw' ? 0 : 1));
