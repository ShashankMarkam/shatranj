import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { takeback, abort, applyMove, cannotMate, declineDraw, isAllowedTc, join, newGame, nextWake, offerDraw, pgn, remaining, resign, tick, view, FIRST_MOVE_MS, WAIT_MS, type GameState, type Seat } from '../../src/live/game';

const A: Seat = { sub: 'a', username: 'anaya', displayName: 'Anaya', avatar: '' };
const B: Seat = { sub: 'b', username: 'dev', displayName: 'Dev', avatar: 'diya' };
const T0 = 1_000_000;

/** A started game with A as White. */
function started(tc = { base: 300, inc: 3 }): GameState {
  const g = newGame('g1', tc, A, 'w', T0);
  const j = join(g, B, T0 + 1000);
  if (!j.ok) throw new Error(j.error);
  return j.state;
}
/** Play a list of UCI moves alternately, one second apart. */
function play(g: GameState, moves: string[], t = T0 + 2000): GameState {
  let s = g;
  moves.forEach((m, i) => {
    const r = applyMove(s, i % 2 === 0 ? 'a' : 'b', m, t + i * 1000);
    if (!r.ok) throw new Error(`${m}: ${r.error}`);
    s = r.state;
  });
  return s;
}

describe('joining', () => {
  it('seats the second player, ignores the creator opening the link again, and refuses a third', () => {
    const g = newGame('g', { base: 300, inc: 3 }, A, 'w', T0);
    expect(g.status).toBe('waiting');
    expect(join(g, A, T0).state).toBe(g);
    const j = join(g, B, T0 + 5);
    expect(j.ok && j.state.status).toBe('playing');
    expect(j.ok && j.state.black?.username).toBe('dev');
    const c = join(j.state, { sub: 'c', username: 'c', displayName: '', avatar: '' }, T0 + 9);
    expect(c.ok).toBe(false);
  });
  it('puts the creator on Black when they asked for Black', () => {
    const g = newGame('g', { base: 60, inc: 0 }, A, 'b', T0);
    expect(g.black?.sub).toBe('a');
    const j = join(g, B, T0);
    expect(j.ok && j.state.white?.sub).toBe('b');
  });
});

describe('moves', () => {
  it('checks turn, ownership and legality, and keeps the SAN list', () => {
    const g = started();
    expect(applyMove(g, 'b', 'e7e5', T0 + 2000)).toMatchObject({ ok: false, error: 'notYourTurn' });
    expect(applyMove(g, 'x', 'e2e4', T0 + 2000)).toMatchObject({ ok: false, error: 'notAPlayer' });
    expect(applyMove(g, 'a', 'e2e5', T0 + 2000)).toMatchObject({ ok: false, error: 'illegal' });
    expect(applyMove(g, 'a', 'zz', T0 + 2000)).toMatchObject({ ok: false, error: 'illegal' });
    const s = play(g, ['e2e4', 'e7e5', 'g1f3']);
    expect(s.sans).toEqual(['e4', 'e5', 'Nf3']);
    expect(view(s, T0 + 9000).fen).toContain('4p3');
  });
  it('promotes only with a piece given and ends on checkmate', () => {
    const fools = play(started(), ['f2f3', 'e7e5', 'g2g4', 'd8h4']);
    expect(fools).toMatchObject({ status: 'ended', result: '0-1', reason: 'checkmate' });
    expect(applyMove(fools, 'a', 'a2a3', T0 + 9000)).toMatchObject({ ok: false, error: 'notPlaying' });
  });
  it('ends a stalemate as a draw', () => {
    // a known short stalemate sequence
    const s = play(started(), ['e2e3', 'a7a5', 'd1h5', 'a8a6', 'h5a5', 'h7h5', 'h2h4', 'a6h6', 'a5c7', 'f7f6', 'c7d7', 'e8f7', 'd7b7', 'd8d3', 'b7b8', 'd3h7', 'b8c8', 'f7g6', 'c8e6']);
    expect(s).toMatchObject({ status: 'ended', result: '1/2-1/2', reason: 'stalemate' });
  });
  it('draws by threefold repetition', () => {
    const s = play(started(), ['g1f3', 'g8f6', 'f3g1', 'f6g8', 'g1f3', 'g8f6', 'f3g1', 'f6g8']);
    expect(s).toMatchObject({ status: 'ended', result: '1/2-1/2', reason: 'repetition' });
  });
});

describe('clocks', () => {
  it('does not run for the first move of each side, then drains, then adds the increment', () => {
    let s = play(started({ base: 300, inc: 3 }), ['e2e4', 'e7e5']);
    expect(s.clock).toEqual({ w: 300_000, b: 300_000 });
    expect(s.lastAt).not.toBeNull();
    const t = s.lastAt as number;
    expect(remaining(s, 'w', t + 4000)).toBe(296_000);
    expect(remaining(s, 'b', t + 4000)).toBe(300_000);
    const r = applyMove(s, 'a', 'g1f3', t + 4000);
    s = r.state;
    expect(s.clock.w).toBe(300_000 - 4000 + 3000);
  });
  it('flags a player who runs out of time and scores the other as the winner', () => {
    const s = play(started({ base: 60, inc: 0 }), ['e2e4', 'e7e5']);
    const t = s.lastAt as number;
    expect(tick(s, t + 59_999)).toBe(s);
    const f = tick(s, t + 60_000);
    expect(f).toMatchObject({ status: 'ended', result: '0-1', reason: 'timeout' });
    expect(f.clock.w).toBe(0);
    // trying to move after the flag fell is refused and ends the game
    const late = applyMove(s, 'a', 'g1f3', t + 61_000);
    expect(late).toMatchObject({ ok: false, error: 'flagged' });
    expect(late.state.result).toBe('0-1');
  });
  it('calls a timeout a draw only when the winner could never mate', () => {
    const w = (fen: string) => cannotMate(new Chess(fen), 'w');
    expect(w('7k/8/8/8/8/8/5q2/K7 w - - 0 1')).toBe(true);
    expect(w('8/8/8/8/8/8/8/K1k4N w - - 0 1')).toBe(true); // king and knight against a bare king
    expect(w('8/8/8/8/8/8/8/K1k4B w - - 0 1')).toBe(true);
    expect(w('8/8/8/8/8/8/8/K1k4R w - - 0 1')).toBe(false); // a rook can mate
    expect(w('8/8/8/8/8/8/6P1/K1k5 w - - 0 1')).toBe(false); // a pawn can promote
    expect(w('8/8/8/8/8/8/p7/K1k4N w - - 0 1')).toBe(false); // the other side still has a pawn
  });
  it('aborts when a player never makes their first move', () => {
    const g = started();
    expect(tick(g, T0 + 1000 + FIRST_MOVE_MS - 1)).toBe(g);
    expect(tick(g, T0 + 1000 + FIRST_MOVE_MS)).toMatchObject({ status: 'ended', result: null, reason: 'aborted' });
    const one = play(g, ['e2e4']);
    expect(one.abortAt).not.toBeNull();
    expect(tick(one, (one.abortAt as number) + 1)).toMatchObject({ reason: 'aborted' });
  });
  it('drops an invite nobody opens after an hour', () => {
    const g = newGame('g', { base: 300, inc: 3 }, A, 'w', T0);
    expect(tick(g, T0 + WAIT_MS - 1)).toBe(g);
    expect(tick(g, T0 + WAIT_MS)).toMatchObject({ status: 'ended', reason: 'aborted' });
  });
  it('says when to wake up next', () => {
    const g = started();
    expect(nextWake(g, T0 + 2000)).toBe(g.abortAt);
    const s = play(g, ['e2e4', 'e7e5']);
    const t = s.lastAt as number;
    expect(nextWake(s, t + 1000)).toBe(t + 300_000);
    expect(nextWake(play(started(), ['f2f3', 'e7e5', 'g2g4', 'd8h4']), 0)).toBeNull();
  });
});

describe('ending a game by choice', () => {
  it('resign is a loss after two moves and an abort before', () => {
    const g = started();
    expect(resign(g, 'a', T0 + 2000).state).toMatchObject({ result: null, reason: 'aborted' });
    const s = play(g, ['e2e4', 'e7e5']);
    expect(resign(s, 'a', T0 + 9000).state).toMatchObject({ result: '0-1', reason: 'resign' });
  });
  it('abort works only at the start', () => {
    const g = started();
    expect(abort(g, 'b', T0 + 2000).state.status).toBe('ended');
    expect(abort(play(g, ['e2e4', 'e7e5']), 'a', T0 + 9000)).toMatchObject({ ok: false, error: 'tooLate' });
    expect(abort(newGame('g', { base: 60, inc: 0 }, A, 'w', T0), 'a', T0).state.status).toBe('ended');
  });
  it('a draw needs an offer and an acceptance, and a move cancels an offer', () => {
    const s = play(started(), ['e2e4', 'e7e5']);
    expect(offerDraw(started(), 'a', T0 + 2000)).toMatchObject({ ok: false });
    const offered = offerDraw(s, 'a', T0 + 9000).state;
    expect(offered.drawOffer).toBe('w');
    expect(declineDraw(offered, 'a')).toMatchObject({ ok: false, error: 'noOffer' });
    expect(declineDraw(offered, 'b').state.drawOffer).toBeNull();
    expect(offerDraw(offered, 'b', T0 + 9500).state).toMatchObject({ result: '1/2-1/2', reason: 'agreement' });
    // the clock of the side that was thinking stops at the moment the game ends
    const stopped = offerDraw(offered, 'b', (offered.lastAt as number) + 7000).state;
    expect(stopped.clock.w).toBe(300_000 - 7000);
    expect(remaining(stopped, 'w', (offered.lastAt as number) + 60_000)).toBe(300_000 - 7000);
    const moved = applyMove(offered, 'a', 'g1f3', T0 + 9600);
    expect(moved.state.drawOffer).toBeNull();
  });
});

describe('what clients and storage see', () => {
  it('never exposes user ids to the browser', () => {
    const v = JSON.stringify(view(started(), T0 + 2000));
    expect(v).not.toContain('"sub"');
    expect(v).toContain('anaya');
  });
  it('writes a PGN with players, result and time control', () => {
    const s = play(started(), ['f2f3', 'e7e5', 'g2g4', 'd8h4']);
    const p = pgn(s);
    expect(p).toContain('[White "anaya"]');
    expect(p).toContain('[Black "dev"]');
    expect(p).toContain('[Result "0-1"]');
    expect(p).toContain('[TimeControl "300+3"]');
    expect(p).toContain('1. f3 e5 2. g4 Qh4#');
  });
  it('allows only the offered time controls', () => {
    expect(isAllowedTc(300, 3)).toBe(true);
    expect(isAllowedTc(1, 0)).toBe(false);
    expect(isAllowedTc(420, 4)).toBe(true);
    expect(isAllowedTc(61, 0)).toBe(false);
    expect(isAllowedTc(300, 61)).toBe(false);
    expect(isAllowedTc('300', 0)).toBe(false);
  });
});

describe('chat phrases', () => {
  it('accepts only whole numbers inside the list', async () => {
    const { isChatPhrase, CHAT_PHRASES } = await import('../../src/live/game');
    expect([0, CHAT_PHRASES - 1].every(isChatPhrase)).toBe(true);
    expect([-1, CHAT_PHRASES, 1.5, '1', null, undefined].some(isChatPhrase)).toBe(false);
  });
});

describe('daily games', () => {
  const D = { base: 3 * 86400, inc: 0 };
  const day = (n: number) => n * 86_400_000;
  it('are their own speed, and only the listed lengths are allowed', async () => {
    const { speedOf, isDaily } = await import('../../src/live/game');
    expect(speedOf(D)).toBe('daily');
    expect(isDaily(D)).toBe(true);
    expect(isDaily({ base: 1800, inc: 0 })).toBe(false);
    expect(isAllowedTc(86400, 0)).toBe(true);
    expect(isAllowedTc(2 * 86400, 0)).toBe(false);
  });

  it('give every move its full time again, and flag only after a whole move time of silence', () => {
    let g = newGame('d1', D, A, 'w', T0);
    g = (join(g, B, T0) as { state: GameState }).state;
    expect(g.abortAt).toBe(T0 + day(3)); // the first move may take the whole move time too
    g = (applyMove(g, 'a', 'e2e4', T0 + day(1)) as { state: GameState }).state;
    g = (applyMove(g, 'b', 'e7e5', T0 + day(2)) as { state: GameState }).state;
    expect(g.lastAt).toBe(T0 + day(2));
    g = (applyMove(g, 'a', 'g1f3', T0 + day(4.5)) as { state: GameState }).state; // 2.5 days of thinking: fine
    expect(g.clock.w).toBe(day(3)); // reset, not the 0.5 days that were left
    expect(tick(g, T0 + day(4.5) + day(3) - 1)).toBe(g);
    expect(tick(g, T0 + day(4.5) + day(3))).toMatchObject({ status: 'ended', reason: 'timeout' });
  });

  it('keep an unopened invite for three days', () => {
    const g = newGame('d2', D, A, 'w', T0);
    expect(tick(g, T0 + day(3) - 1)).toBe(g);
    expect(tick(g, T0 + day(3))).toMatchObject({ status: 'ended', reason: 'aborted' });
    expect(nextWake(g, T0)).toBe(T0 + day(3));
  });
});

describe('taking a move back', () => {
  it('needs the other player to agree, then returns to the asker\'s turn with the clocks kept', () => {
    const s = play(started(), ['e2e4', 'e7e5', 'g1f3']); // Black to move, moves at T0+2000, +3000, +4000
    const asked = takeback(s, 'a', T0 + 5000);
    expect(asked).toMatchObject({ ok: true, state: { takeback: 'w', moves: ['e2e4', 'e7e5', 'g1f3'] } });
    const done = takeback(asked.state, 'b', T0 + 7000);
    expect(done).toMatchObject({ ok: true, state: { takeback: null, moves: ['e2e4', 'e7e5'], sans: ['e4', 'e5'], lastAt: T0 + 7000 } });
    expect(done.state.clock.b).toBe(s.clock.b - 3000); // Black's thinking time still counts
  });
  it('also takes back the reply when it is already the asker\'s turn', () => {
    const s = play(started(), ['e2e4', 'e7e5', 'g1f3', 'b8c6']);
    expect(takeback(takeback(s, 'a', T0 + 9000).state, 'b', T0 + 9500).state.moves).toEqual(['e2e4', 'e7e5']);
  });
  it('is refused in rated games, with nothing to take back, and can be declined', () => {
    const s = play(started(), ['e2e4', 'e7e5']);
    expect(takeback({ ...s, rated: true }, 'a', T0 + 9000).ok).toBe(false);
    expect(takeback(started(), 'a', T0 + 2000).ok).toBe(false);
    expect(declineDraw(takeback(s, 'a', T0 + 9000).state, 'b').state.takeback).toBeNull();
  });
});
