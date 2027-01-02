// The rules of a live game, as plain functions with no server code in them: the Worker calls these, and the tests do too.
// Every function takes the state and `now` (ms) and returns the next state, so nothing here reads a clock or stores anything.
import type { Stake } from './glicko';
import { Chess } from 'chess.js';

export type Color = 'w' | 'b';
export interface Seat { sub: string; username: string; displayName: string; avatar: string; flair?: string; /** rating at the time of sitting down, with a ? while it is still settling */ rating?: number; prov?: boolean }
export interface TimeControl { base: number; inc: number } // seconds
export type Result = '1-0' | '0-1' | '1/2-1/2';
export type Speed = 'bullet' | 'blitz' | 'rapid' | 'classical' | 'daily';
export interface RatingChange { w: { from: number; to: number }; b: { from: number; to: number } }
export type Reason = 'checkmate' | 'resign' | 'timeout' | 'stalemate' | 'insufficient' | 'repetition' | 'fifty' | 'agreement' | 'aborted';

export interface GameState {
  id: string;
  tc: TimeControl;
  white: Seat | null;
  black: Seat | null;
  moves: string[]; // UCI
  sans: string[];
  /** ms on each clock as of `lastAt` */
  clock: { w: number; b: number };
  /** when the side to move's clock started; null until both sides have made their first move */
  lastAt: number | null;
  /** until both players have moved once, the game is aborted if the side to move has not moved by this time */
  abortAt: number | null;
  status: 'waiting' | 'playing' | 'ended';
  result: Result | null;
  reason: Reason | null;
  drawOffer: Color | null;
  /** who asked to take a move back (casual games only); missing on games made before this existed */
  takeback?: Color | null;
  createdAt: number;
  startedAt: number | null;
  endedAt: number | null;
  /** a rated game changes both players' ratings when it ends */
  rated: boolean;
  ratingChange: RatingChange | null;
  /** what a win, draw or loss is worth, set when a rated game starts */
  stakes?: { w: Stake; b: Stake };
  /** A private challenge can only be accepted by this account. */
  invitedSub?: string;
}

export const TIME_CONTROLS: TimeControl[] = [
  { base: 60, inc: 0 }, { base: 180, inc: 2 }, { base: 300, inc: 3 }, { base: 600, inc: 0 }, { base: 900, inc: 10 }, { base: 1800, inc: 0 },
  // daily (correspondence) games: each move gets this long, no increment. Kept last so the live controls keep their numbers.
  { base: 86400, inc: 0 }, { base: 3 * 86400, inc: 0 }, { base: 7 * 86400, inc: 0 },
];
export const isDaily = (tc: TimeControl): boolean => tc.base >= 86400;
/** Lichess's rule: the game's estimated length (base plus 40 increments) decides the speed. */
export const speedOf = (tc: TimeControl): Speed => {
  if (isDaily(tc)) return 'daily';
  const t = tc.base + 40 * tc.inc;
  return t < 180 ? 'bullet' : t < 480 ? 'blitz' : t < 1500 ? 'rapid' : 'classical';
};
/** The listed controls, or your own: half a minute to 90 minutes a side in half-minute steps, up to 60 seconds added a move. */
export const isAllowedTc = (base: unknown, inc: unknown): boolean => TIME_CONTROLS.some((t) => t.base === base && t.inc === inc)
  || (Number.isInteger(base) && Number.isInteger(inc) && (base as number) % 30 === 0 && (base as number) >= 30 && (base as number) <= 5400 && (inc as number) >= 0 && (inc as number) <= 60);
export const FIRST_MOVE_MS = 60_000; // each player's first move; after that the clocks run
export const WAIT_MS = 60 * 60_000; // an invite nobody opens is dropped after an hour (three days for a daily game)
export const firstMoveMs = (tc: TimeControl): number => (isDaily(tc) ? tc.base * 1000 : FIRST_MOVE_MS);
export const waitMs = (tc: TimeControl): number => (isDaily(tc) ? 3 * 86400_000 : WAIT_MS);

export type Outcome<T = GameState> = { ok: true; state: T } | { ok: false; error: string; state: GameState };
const ok = (state: GameState): Outcome => ({ ok: true, state });
const no = (state: GameState, error: string): Outcome => ({ ok: false, error, state });

export function newGame(id: string, tc: TimeControl, creator: Seat, side: Color, now: number, rated = false): GameState {
  return {
    id, tc, white: side === 'w' ? creator : null, black: side === 'b' ? creator : null,
    moves: [], sans: [], clock: { w: tc.base * 1000, b: tc.base * 1000 }, lastAt: null, abortAt: null,
    status: 'waiting', result: null, reason: null, drawOffer: null, createdAt: now, startedAt: null, endedAt: null, rated, ratingChange: null,
  };
}

/** Chat is a fixed list of friendly phrases (no free text between strangers); the list lives in the i18n files as chat.phrase0...7. */
export const CHAT_PHRASES = 8;
export const isChatPhrase = (k: unknown): k is number => typeof k === 'number' && Number.isInteger(k) && k >= 0 && k < CHAT_PHRASES;
export const roleOf = (s: GameState, sub: string): Color | null => (s.white?.sub === sub ? 'w' : s.black?.sub === sub ? 'b' : null);
export const turnOf = (s: GameState): Color => (s.moves.length % 2 === 0 ? 'w' : 'b');
const other = (c: Color): Color => (c === 'w' ? 'b' : 'w');

/** The second player takes the open seat. Opening your own invite again is fine; a third person, or the creator's other tab, is not a new player. */
export function join(s: GameState, seat: Seat, now: number): Outcome {
  if (roleOf(s, seat.sub)) return ok(s);
  if (s.status !== 'waiting' || (s.invitedSub && seat.sub !== s.invitedSub)) return no(s, 'full');
  const next = { ...s, white: s.white ?? seat, black: s.black ?? seat, status: 'playing' as const, startedAt: now, abortAt: now + firstMoveMs(s.tc) };
  return ok(next);
}

/** The invited player says no: the waiting game ends, with no winner. */
export function declineInvite(s: GameState, sub: string, now: number): Outcome {
  return s.status === 'waiting' && s.invitedSub === sub ? ok(end(s, null, 'aborted', now)) : no(s, 'gone');
}

/** Time left on a clock right now (the running side's clock keeps draining). */
export function remaining(s: GameState, color: Color, now: number): number {
  return s.status === 'playing' && s.lastAt !== null && turnOf(s) === color ? s.clock[color] - (now - s.lastAt) : s.clock[color];
}

function replay(moves: string[]): Chess {
  const c = new Chess();
  for (const m of moves) c.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] });
  return c;
}

function end(s: GameState, result: Result | null, reason: Reason, now: number): GameState {
  // freeze the clock of the side that was thinking, so the final times shown are true
  const clock = { ...s.clock };
  if (s.status === 'playing' && s.lastAt !== null) clock[turnOf(s)] = Math.max(0, clock[turnOf(s)] - (now - s.lastAt));
  return { ...s, clock, status: 'ended', result, reason, drawOffer: null, takeback: null, lastAt: null, abortAt: null, endedAt: now };
}

export function applyMove(s: GameState, sub: string, uci: string, now: number): Outcome {
  if (s.status !== 'playing') return no(s, 'notPlaying');
  const me = roleOf(s, sub);
  if (!me) return no(s, 'notAPlayer');
  if (turnOf(s) !== me) return no(s, 'notYourTurn');
  const flagged = tick(s, now);
  if (flagged.status === 'ended') return { ok: false, error: 'flagged', state: flagged };
  if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci)) return no(s, 'illegal');
  const chess = replay(s.moves);
  let played;
  try {
    played = chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  } catch {
    return no(s, 'illegal');
  }
  const clock = { ...s.clock };
  if (isDaily(s.tc)) clock[me] = s.tc.base * 1000; // a daily move gets its full time again
  else if (s.lastAt !== null) clock[me] = clock[me] - (now - s.lastAt) + s.tc.inc * 1000;
  const moves = [...s.moves, uci];
  let next: GameState = { ...s, moves, sans: [...s.sans, played.san], clock, drawOffer: null, takeback: null, lastAt: moves.length >= 2 ? now : null, abortAt: moves.length === 1 ? now + firstMoveMs(s.tc) : null };
  if (chess.isCheckmate()) next = end(next, me === 'w' ? '1-0' : '0-1', 'checkmate', now);
  else if (chess.isStalemate()) next = end(next, '1/2-1/2', 'stalemate', now);
  else if (chess.isInsufficientMaterial()) next = end(next, '1/2-1/2', 'insufficient', now);
  else if (chess.isThreefoldRepetition()) next = end(next, '1/2-1/2', 'repetition', now);
  else if (chess.isDrawByFiftyMoves()) next = end(next, '1/2-1/2', 'fifty', now);
  return ok(next);
}

/** Leaving before the second move is an abort, with no winner. After that it is a loss. */
export function resign(s: GameState, sub: string, now: number): Outcome {
  const me = roleOf(s, sub);
  if (s.status !== 'playing' || !me) return no(s, 'notPlaying');
  if (s.moves.length < 2) return ok(end(s, null, 'aborted', now));
  return ok(end(s, me === 'w' ? '0-1' : '1-0', 'resign', now));
}

export function abort(s: GameState, sub: string, now: number): Outcome {
  if (!roleOf(s, sub)) return no(s, 'notAPlayer');
  if (s.status === 'waiting' || (s.status === 'playing' && s.moves.length < 2)) return ok(end(s, null, 'aborted', now));
  return no(s, 'tooLate');
}

/** Offer a draw. If the opponent already offered, that is acceptance. */
export function offerDraw(s: GameState, sub: string, now: number): Outcome {
  const me = roleOf(s, sub);
  if (s.status !== 'playing' || !me || s.moves.length < 2) return no(s, 'notNow');
  if (s.drawOffer === other(me)) return ok(end(s, '1/2-1/2', 'agreement', now));
  return ok({ ...s, drawOffer: me });
}

export function declineDraw(s: GameState, sub: string): Outcome {
  const me = roleOf(s, sub);
  if (!me || (s.drawOffer !== other(me) && s.takeback !== other(me))) return no(s, 'noOffer');
  return ok({ ...s, drawOffer: null, takeback: null });
}

/** Ask to take back your last move, in casual games only. If the opponent already asked, this is a yes to them. */
export function takeback(s: GameState, sub: string, now: number): Outcome {
  const me = roleOf(s, sub);
  if (s.status !== 'playing' || !me || s.rated) return no(s, 'notNow');
  const asker = s.takeback === other(me) ? s.takeback : me;
  // back to the asker's turn: their own move, plus the reply if there was one
  const n = turnOf(s) === asker ? 2 : 1;
  if (s.moves.length < n) return no(s, 'notNow');
  if (asker === me) return ok({ ...s, takeback: me });
  const clock = { ...s.clock, [turnOf(s)]: remaining(s, turnOf(s), now) };
  if (isDaily(s.tc)) clock[asker] = s.tc.base * 1000;
  const moves = s.moves.slice(0, -n);
  return ok({ ...s, moves, sans: s.sans.slice(0, -n), clock, drawOffer: null, takeback: null, lastAt: moves.length >= 2 ? now : null, abortAt: moves.length < 2 ? now + firstMoveMs(s.tc) : null });
}

/** A timeout is a draw only when the winner could never checkmate: a bare king, or a single minor piece against a bare king. */
export function cannotMate(game: Chess, winner: Color): boolean {
  const pieces = game.board().flat().filter((p) => p && p.type !== 'k') as { type: string; color: Color }[];
  const mine = pieces.filter((p) => p.color === winner);
  const theirs = pieces.filter((p) => p.color !== winner);
  // bishops that all stand on one square colour can never mate, however many there are
  const shades = new Set(game.board().flatMap((row, r) => row.flatMap((p, f) => (p?.type === 'b' ? [(r + f) % 2] : []))));
  if (shades.size === 1 && pieces.every((p) => p.type === 'b')) return true;
  return mine.length === 0 || (theirs.length === 0 && mine.length === 1 && (mine[0].type === 'n' || mine[0].type === 'b'));
}

/** Apply anything the clock has decided: an aborted start, a forgotten invite, a flag. Returns the same object when nothing changed. */
export function tick(s: GameState, now: number): GameState {
  if (s.status === 'waiting') return now >= s.createdAt + waitMs(s.tc) ? end(s, null, 'aborted', now) : s;
  if (s.status !== 'playing') return s;
  if (s.abortAt !== null && now >= s.abortAt) return end(s, null, 'aborted', now);
  if (s.lastAt === null) return s;
  const loser = turnOf(s);
  if (remaining(s, loser, now) > 0) return s;
  const winner = other(loser);
  const t: GameState = { ...s, clock: { ...s.clock, [loser]: 0 } };
  return cannotMate(replay(s.moves), winner) ? end(t, '1/2-1/2', 'timeout', now) : end(t, winner === 'w' ? '1-0' : '0-1', 'timeout', now);
}

/** When the server should next wake up to call tick, or null when nothing is pending. */
export function nextWake(s: GameState, now: number): number | null {
  if (s.status === 'waiting') return s.createdAt + waitMs(s.tc);
  if (s.status !== 'playing') return null;
  const times = [s.abortAt, s.lastAt === null ? null : now + remaining(s, turnOf(s), now)].filter((x): x is number => x !== null);
  return times.length ? Math.min(...times) : null;
}

export interface GameView {
  id: string;
  tc: TimeControl;
  white: Omit<Seat, 'sub'> | null;
  black: Omit<Seat, 'sub'> | null;
  moves: string[];
  sans: string[];
  fen: string;
  clock: { w: number; b: number };
  running: boolean;
  status: GameState['status'];
  result: Result | null;
  reason: Reason | null;
  drawOffer: Color | null;
  /** undefined when the server is older than this feature */
  takeback?: Color | null;
  rated: boolean;
  ratingChange: RatingChange | null;
  /** undefined for casual games, or when the server is older than this feature */
  stakes?: { w: Stake; b: Stake };
  /** A private challenge can only be accepted by this account. */
  invitedSub?: string;
  serverNow: number;
}

const pub = (x: Seat | null) => (x ? { username: x.username, displayName: x.displayName, avatar: x.avatar, flair: x.flair, rating: x.rating, prov: x.prov } : null);
/** What a browser may see: no user ids, clocks already worked out for this moment. */
export function view(s: GameState, now: number): GameView {
  return {
    id: s.id, tc: s.tc, white: pub(s.white), black: pub(s.black), moves: s.moves, sans: s.sans, fen: replay(s.moves).fen(),
    clock: { w: remaining(s, 'w', now), b: remaining(s, 'b', now) }, running: s.status === 'playing' && s.lastAt !== null,
    status: s.status, result: s.result, reason: s.reason, drawOffer: s.drawOffer, takeback: s.takeback ?? null, rated: s.rated, ratingChange: s.ratingChange, stakes: s.stakes, serverNow: now,
  };
}

export function pgn(s: GameState): string {
  const c = new Chess();
  const date = new Date(s.startedAt ?? s.createdAt).toISOString().slice(0, 10).replace(/-/g, '.');
  c.setHeader('Event', 'Shatranj friendly game');
  c.setHeader('Date', date);
  c.setHeader('White', s.white?.username ?? '?');
  c.setHeader('Black', s.black?.username ?? '?');
  c.setHeader('Result', s.result ?? '*');
  c.setHeader('TimeControl', `${s.tc.base}+${s.tc.inc}`);
  if (s.rated) c.setHeader('Rated', 'true');
  for (const m of s.moves) c.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] });
  return c.pgn();
}
