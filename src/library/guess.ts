import { Chess } from 'chess.js';
import { playUci } from '../chess/moves';
import { winPercent } from '../engine/score';
import { IDEAS, type Idea } from '../content/greats';

const MOST = 10; // moves to guess in one game
const FROM = 12; // the opening is not a guess

/**
 * The moves worth guessing for one side: every key moment, then the most telling of the others.
 * A move with no real choice (few legal moves, or simply taking back) is left out. `best` holds the engine's move at every position, when known.
 */
export function guessPlies(moves: string[], side: 'w' | 'b', moments: number[] = [], best?: string[]): number[] {
  const c = new Chess();
  const rest: number[] = [];
  const picked: number[] = [];
  let took = '';
  moves.forEach((uci, i) => {
    const mine = (i % 2 === 0) === (side === 'w');
    if (mine && moments.includes(i + 1)) picked.push(i);
    else if (mine && i >= FROM && c.moves().length > 5 && uci.slice(2, 4) !== took && (!best || best[i] === uci)) rest.push(i);
    took = playUci(c, uci)?.captured ? uci.slice(2, 4) : '';
  });
  const need = Math.max(0, MOST - picked.length);
  const step = Math.max(1, rest.length / Math.max(1, need));
  const extra = Array.from({ length: Math.min(need, rest.length) }, (_, k) => rest[Math.floor(k * step)]);
  return [...picked, ...extra].sort((a, b) => a - b);
}

/** What a guess is worth: the same move 3; one that keeps as good a game 2; a little worse 1. Scores are White's, in centipawns, after each move. */
export function guessPoints(same: boolean, side: 'w' | 'b', theirs: number, yours: number): 0 | 1 | 2 | 3 {
  if (same) return 3;
  const lost = (winPercent(theirs) - winPercent(yours)) * (side === 'w' ? 1 : -1);
  return lost <= 5 ? 2 : lost <= 12 ? 1 : 0;
}

/** The right idea among two others, in an order that depends only on the position in the game. */
export function ideaChoices(idea: Idea, ply: number): Idea[] {
  const at = IDEAS.indexOf(idea);
  const others = [IDEAS[(at + 3 + (ply % 5)) % IDEAS.length], IDEAS[(at + 9 + (ply % 4)) % IDEAS.length]];
  const all = [...others];
  all.splice(ply % 3, 0, idea);
  return all;
}

/** Moves that threw away a lot, from White's score at every position. */
export function slips(cp: number[]): { ply: number; grade: 'blunder' | 'mistake' }[] {
  return cp.slice(1).flatMap<{ ply: number; grade: 'blunder' | 'mistake' }>((now, i) => {
    const lost = (winPercent(cp[i]) - winPercent(now)) * (i % 2 === 0 ? 1 : -1);
    return lost >= 20 ? [{ ply: i + 1, grade: 'blunder' }] : lost >= 10 ? [{ ply: i + 1, grade: 'mistake' }] : [];
  });
}
