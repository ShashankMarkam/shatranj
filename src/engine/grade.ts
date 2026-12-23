import { Chess } from 'chess.js';
import { VALUE, worstCapture } from '../chess/nudge';
import { playUci } from '../chess/moves';
import { averageAccuracy, winLoss } from './review';
import { scoreToCp, winPercent, type Score } from './score';

/** What a move was worth, best first. The review's own nine labels; the live coach keeps its five in review.ts. */
export const GRADES = ['brilliant', 'great', 'best', 'book', 'good', 'inaccuracy', 'mistake', 'miss', 'blunder'] as const;
export type Grade = (typeof GRADES)[number];
export const isSlip = (g: Grade): boolean => g === 'inaccuracy' || isError(g);
export const isError = (g: Grade): boolean => g === 'mistake' || g === 'miss' || g === 'blunder';

export type Colour = 'w' | 'b';
/** The engine's view of one position: its score (White's side) and its best lines. No lines when the game is over. */
export interface Checked { score: Score; lines: { uci: string; pv: string[]; score: Score }[] }

const chance = (s: Score, side: Colour): number => { const w = winPercent(scoreToCp(s)); return side === 'w' ? w : 100 - w; };
export const OK_LOSS = 5; // win chance (percent) a move may cost and still be fine

/**
 * Quick searches miss things that the next position shows plainly. Going back through the game, a position is worth
 * what its best move led to when that move was played, and never less to the player on turn than the move they found.
 */
export function settle(seen: Checked[], moves: string[], turns: Colour[]): Checked[] {
  const out = [...seen];
  for (let i = out.length - 2; i >= 0; i--) {
    const next = out[i + 1].score;
    if (out[i].lines[0]?.uci === moves[i] || chance(next, turns[i]) > chance(out[i].score, turns[i])) out[i] = { ...out[i], score: next };
  }
  return out;
}

/** `prev` is the move before this one, and what it cost the other side. */
export function gradeMove(fen: string, uci: string, before: Checked, after: Score, book: boolean, prev?: { uci: string; loss: number }): { grade: Grade; loss: number } {
  const c = new Chess(fen);
  const side = c.turn();
  const choices = c.moves().length;
  const m = playUci(c, uci);
  const best = before.lines[0]?.uci === uci || c.isCheckmate();
  // two short searches can disagree a little, so the engine's own first choice never counts as a loss
  const loss = best ? 0 : winLoss(before.score, after, side);
  if (book && loss < 10) return { grade: 'book', loss };
  if (best && m) {
    const other = before.lines[1];
    const recapture = prev?.uci.slice(2, 4) === m.to && !!m.captured;
    const give = c.isGameOver() ? null : worstCapture(c);
    // the piece just moved is the one on offer, not something that was already hanging
    const given = give && give.square === m.to && give.piece !== 'p' ? give.gain - (m.captured ? VALUE[m.captured] : 0) : 0;
    if (given >= 2 && !recapture && chance(after, side) >= 45 && (!other || chance(other.score, side) < 90)) return { grade: 'brilliant', loss };
    const free = m.captured && (VALUE[m.captured] > VALUE[m.piece] || !c.isAttacked(m.to, c.turn()));
    if (other && choices > 1 && !recapture && !free && winLoss(before.score, other.score, side) >= 15) return { grade: 'great', loss };
    return { grade: 'best', loss };
  }
  if (loss < OK_LOSS) return { grade: 'good', loss };
  if (loss < 10) return { grade: 'inaccuracy', loss };
  // a chance the other side had just given, or a forced mate, let go without losing the game
  const hadMate = (before.score.mate ?? 0) * (side === 'w' ? 1 : -1) > 0;
  if ((hadMate || (prev && prev.loss >= 10)) && chance(after, side) >= 40) return { grade: 'miss', loss };
  return { grade: loss >= 15 ? 'blunder' : 'mistake', loss };
}

export type Phase = 'opening' | 'middlegame' | 'endgame';
export const PHASES: Phase[] = ['opening', 'middlegame', 'endgame'];

/** The phase each move was played in: the opening ends after 12 moves or when pieces come off, the endgame starts with six pieces left. */
export function phasesOf(fens: string[]): Phase[] {
  let at = 0;
  return fens.map((f, i) => {
    const pieces = (f.split(' ')[0].match(/[qrbn]/gi) ?? []).length;
    at = Math.max(at, pieces <= 6 ? 2 : pieces <= 10 || i >= 24 ? 1 : 0);
    return PHASES[at];
  });
}

export interface Played { mover: Colour; loss: number; grade: Grade }

export function accuracyOf(moves: Played[], side: Colour): number | null {
  const a = averageAccuracy(moves.filter((m) => m.mover === side).map((m) => m.loss));
  return a === null ? null : Math.round(a);
}

const PLAYS_LIKE: [number, number][] = [[40, 250], [55, 500], [65, 800], [75, 1200], [82, 1550], [88, 1900], [93, 2250], [97, 2600]];
/** A rough rating for one game from its accuracy, to the nearest 50. Null for a short game, where it would mean nothing. */
export function playsLike(moves: Played[], side: Colour): number | null {
  const acc = averageAccuracy(moves.filter((m) => m.mover === side).map((m) => m.loss));
  if (acc === null || moves.filter((m) => m.mover === side).length < 10) return null;
  const k = Math.max(1, PLAYS_LIKE.findIndex(([a]) => acc <= a) === -1 ? PLAYS_LIKE.length - 1 : PLAYS_LIKE.findIndex(([a]) => acc <= a));
  const [[a0, r0], [a1, r1]] = [PLAYS_LIKE[k - 1], PLAYS_LIKE[k]];
  const x = Math.max(0, Math.min(1, (acc - a0) / (a1 - a0)));
  return Math.round((r0 + x * (r1 - r0)) / 50) * 50;
}

/** How far the score moved for `side`, in pawns, with everything past 10 counted as 10. */
export function swing(before: Score, after: Score, side: Colour): number {
  const p = (s: Score) => Math.max(-10, Math.min(10, scoreToCp(s) / 100));
  return Math.round((p(after) - p(before)) * (side === 'w' ? 10 : -10)) / 10;
}

/** How many of the game's first moves follow a known opening line. */
export function bookLength(moves: string[], lines: Iterable<{ uci: string[] }>): number {
  let most = 0;
  for (const { uci } of lines) {
    let k = 0;
    while (k < uci.length && k < moves.length && uci[k] === moves[k]) k++;
    most = Math.max(most, k);
  }
  return most;
}

/** Turning points in game order: your errors and finds, and their errors. */
export const isMoment = (m: Played, you: Colour): boolean => (m.mover === you ? isError(m.grade) || m.grade === 'brilliant' || m.grade === 'great' : m.grade === 'blunder');
