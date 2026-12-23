import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { accuracyOf, bookLength, gradeMove, isMoment, phasesOf, playsLike, settle, swing, type Checked, type Played } from '../../src/engine/grade';
import { THEME_OF, reasonFor } from '../../src/chess/reason';
import { ALL_THEME_IDS } from '../../src/puzzles/themes';

const at = (cp: number, ...lines: [string, number][]): Checked => ({ score: { cp }, lines: lines.map(([uci, x]) => ({ uci, pv: [uci], score: { cp: x } })) });
const START = new Chess().fen();

describe('move labels', () => {
  it('never blames the engine\'s own first choice', () => {
    expect(gradeMove(START, 'e2e4', at(300, ['e2e4', 300], ['d2d4', 290]), { cp: -200 }, false)).toEqual({ grade: 'best', loss: 0 });
  });
  it('names the size of a slip', () => {
    const before = at(0, ['e2e4', 0]);
    const g = (cp: number) => gradeMove(START, 'g2g4', before, { cp }, false).grade;
    expect([g(-20), g(-70), g(-130), g(-400)]).toEqual(['good', 'inaccuracy', 'mistake', 'blunder']);
  });
  it('a known opening move is book, unless it loses something', () => {
    expect(gradeMove(START, 'e2e4', at(20, ['d2d4', 20]), { cp: 10 }, true).grade).toBe('book');
    expect(gradeMove(START, 'e2e4', at(20, ['d2d4', 20]), { cp: -500 }, true).grade).toBe('blunder');
  });
  it('the only good move is great, and a plain recapture is not', () => {
    const before = at(0, ['g1f3', 0], ['e2e4', -400]);
    expect(gradeMove(START, 'g1f3', before, { cp: 0 }, false).grade).toBe('great');
    const take = '4k3/8/8/3p4/4P3/8/8/4K3 w - - 0 1';
    expect(gradeMove(take, 'e4d5', at(0, ['e4d5', 0], ['e1e2', -400]), { cp: 0 }, false, { uci: 'd7d5', loss: 0 }).grade).toBe('best');
  });
  it('a working sacrifice is brilliant, not when the game was already won', () => {
    const fen = 'r1bq1rk1/ppp2ppp/2n2n2/3pp3/1b1P4/2NBPN2/PPP2PPP/R1BQ1RK1 w - - 0 1';
    const go = (second: number) => gradeMove(fen, 'd3h7', at(150, ['d3h7', 150], ['d4e5', second]), { cp: 150 }, false).grade;
    expect(go(20)).toBe('brilliant');
    expect(go(1500)).not.toBe('brilliant');
  });
  it('taking something while another piece hangs is not a sacrifice', () => {
    // White's rook on h1 hangs to the bishop before and after the queen takes a pawn
    const fen = '4k3/8/8/8/4b3/8/p7/Q3K2R w - - 0 1';
    expect(gradeMove(fen, 'a1a2', at(50, ['a1a2', 50], ['e1d1', 40]), { cp: 50 }, false).grade).toBe('best');
  });
  it('letting a gift or a forced mate go is a miss, losing the game over it is a blunder', () => {
    const before = at(500, ['e2e4', 500]);
    expect(gradeMove(START, 'a2a3', before, { cp: 0 }, false, { uci: 'a7a6', loss: 30 }).grade).toBe('miss');
    expect(gradeMove(START, 'a2a3', before, { cp: -600 }, false, { uci: 'a7a6', loss: 30 }).grade).toBe('blunder');
    expect(gradeMove(START, 'a2a3', { score: { mate: 2 }, lines: [{ uci: 'e2e4', pv: [], score: { mate: 2 } }] }, { cp: 100 }, false).grade).toBe('miss');
  });
  it('works the same for Black', () => {
    const fen = new Chess(START); fen.move('e4');
    expect(gradeMove(fen.fen(), 'a7a6', at(0, ['e7e5', 0]), { cp: 400 }, false)).toMatchObject({ grade: 'blunder' });
    expect(gradeMove(fen.fen(), 'a7a6', at(400, ['e7e5', 400]), { cp: 0 }, false).grade).toBe('good');
  });
});

describe('scores that learn from what came next', () => {
  it('carries a missed mate back to the best move that allowed it, and no further than it should', () => {
    // Black's best move was played and White then had mate in 2; the move before was a different choice
    const s = settle([at(700, ['x', 700]), at(286, ['f6d7', 286]), { score: { mate: 2 }, lines: [] }], ['d1d7', 'f6d7'], ['w', 'b']);
    expect(s[1].score).toEqual({ mate: 2 });
    expect(s[0].score).toEqual({ mate: 2 }); // White found better than the first look said
  });
  it('keeps the score when a worse move was played', () => {
    expect(settle([at(100, ['e2e4', 100]), at(-300)], ['g2g4'], ['w'])[0].score).toEqual({ cp: 100 });
  });
});

describe('the summary\'s numbers', () => {
  const moves = (n: number, loss: number): Played[] => Array.from({ length: n * 2 }, (_, i) => ({ mover: i % 2 ? 'b' : 'w', loss: i % 2 ? 0 : loss, grade: 'good' }));
  it('splits a game into phases that never go back', () => {
    const p = phasesOf([START, '4k3/8/8/8/8/8/8/R3K2R w - - 0 1', START]);
    expect(p).toEqual(['opening', 'endgame', 'endgame']);
    expect(phasesOf(Array(30).fill(START))[24]).toBe('middlegame');
  });
  it('gives no accuracy without moves and no rating for a short game', () => {
    expect(accuracyOf([], 'w')).toBeNull();
    expect(accuracyOf(moves(3, 0), 'b')).toBe(100);
    expect(playsLike(moves(9, 5), 'w')).toBeNull();
    expect(playsLike(moves(12, 0), 'w')).toBe(2600);
    expect(playsLike(moves(12, 60), 'w')).toBe(250);
    expect(playsLike(moves(12, 6), 'w')! % 50).toBe(0);
  });
  it('counts a swing for the player, capped at ten pawns', () => {
    expect(swing({ cp: 120 }, { cp: -450 }, 'w')).toBe(-5.7);
    expect(swing({ cp: 0 }, { mate: 3 }, 'b')).toBe(-10);
  });
  it('knows how long the game stayed in book', () => {
    expect(bookLength(['e2e4', 'e7e5', 'a2a3'], [{ uci: ['d2d4'] }, { uci: ['e2e4', 'e7e5', 'g1f3'] }])).toBe(2);
  });
  it('stops at your errors and finds, and at their blunders only', () => {
    const m = (mover: 'w' | 'b', grade: Played['grade']) => isMoment({ mover, grade, loss: 0 }, 'w');
    expect([m('w', 'miss'), m('w', 'great'), m('w', 'inaccuracy'), m('b', 'blunder'), m('b', 'mistake')]).toEqual([true, true, false, true, false]);
  });
});

describe('what was missed', () => {
  it('sees a fork and a pin it can prove', () => {
    expect(reasonFor('r3k3/8/8/3N4/8/8/7P/4K3 w - - 0 1', 'h2h3', 'd5c7').key).toBe('fork');
    expect(reasonFor('4k3/8/8/4n3/8/8/7P/R5K1 w - - 0 1', 'h2h3', 'a1e1')).toMatchObject({ key: 'pin', params: { piece: 'n' } });
  });
  it('links only to puzzle themes that exist', () => {
    for (const id of Object.values(THEME_OF)) expect(ALL_THEME_IDS).toContain(id);
  });
});
