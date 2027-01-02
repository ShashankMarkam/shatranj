import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { momentKey, reasonFor } from '../../src/chess/reason';
import { playUci } from '../../src/chess/moves';
import { filterMistakes, letGo, speedOf, toFix, type MistakeGame } from '../../src/coach/mistakes';
import { danger, pointOf, refute } from '../../src/coach/explain';
import { ownGame, readScan } from '../../src/coach/scan';

const after = (moves: string) => { const c = new Chess(); for (const u of moves.split(' ')) playUci(c, u); return c.fen(); };

describe('naming a mistake', () => {
  it('does not call an even trade a piece left hanging', () => {
    const fen = after('e2e4 e7e5 g1f3 b8c6');
    expect(reasonFor(fen, 'f1b5', 'f1c4').key).not.toBe('hang');
    const trade = after('e2e4 d7d5');
    expect(reasonFor(trade, 'e4d5', 'b1c3', 'd8d5').key).not.toBe('hang');
  });
  it('calls a lost pawn a pawn', () => {
    const r = reasonFor(after('e2e4 d7d5'), 'g1f3', 'e4d5', 'd5e4');
    expect(momentKey(r.key, r.params.piece)).toBe('hangPawn');
  });
  it('names a fork you walked into, not the pawn it takes on the way', () => {
    const fen = after('e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 f3g5 d7d5 e4d5 f6d5 g5f7 e8f7 d1f3 f7e6 b1c3 c6b4');
    expect(reasonFor(fen, 'a2a3', 'e1g1', 'b4c2').key).toBe('allowsFork');
  });
});

describe('careful wording', () => {
  it('does not claim a pin by a piece that can simply be taken', () => {
    const fen = after('e2e4 d7d5 e4d5 d8d5 b1c3 d5a5 d2d4 c7c6 g1f3 c8g4 h2h3 g4h5 g2g4 h5g6 f3e5 e7e6 h3h4 f8b4 c1d2');
    expect(reasonFor(fen, 'a5b6', 'b4c3').key).not.toBe('pin');
  });
  it('calls a capture that loses material a sacrifice, not a trade', () => {
    expect(pointOf(after('e2e4 e7e5 f1c4 g8f6'), 'c4f7')[0].key).toBe('sacrifice');
  });
  it('learns nothing from a game that is not one of yours', () => {
    const played = { moves: ['e2e4', 'e7e5'], you: 'w' as const, botId: 'meera', botRating: 800, result: '1-0' };
    expect(ownGame(played, [])).toBeUndefined();
    expect(ownGame(played, [{ moves: played.moves }])).toBeDefined();
    expect(ownGame({ ...played, start: '8/8/8/8/8/8/8/8 w - - 0 1' }, [{ moves: played.moves }])).toBeUndefined();
  });
});

describe('explaining', () => {
  it('sees a piece that only a longer exchange wins', () => {
    expect(danger('r3kb1r/pp1q4/2n5/2p1p1N1/P1NpP1n1/1P1P1QK1/1BP2P2/R3R3 b kq - 0 18')).toMatchObject({ piece: 'n', square: 'g4', attacker: 'q' });
  });
  it('says what a good move does and why a bad one fails', () => {
    expect(pointOf(after('e2e4 e7e5 g1f3 b8c6 f1c4 g8f6'), 'e1g1')[0].key).toBe('castle');
    expect(refute(after('e2e4 d7d5'), 'g1f3', 'd5e4')).toMatchObject({ key: 'takes', piece: 'p' });
  });
});

describe('the mistakes list', () => {
  const game: MistakeGame = { key: 'k', at: '2026-12-20', you: 'w', result: 'lost', source: 'pgn', speed: 'blitz', name: 'x', slips: [{ ply: 2, key: 'hang', phase: 'opening' }, { ply: 40, key: 'fork', phase: 'middlegame' }] };
  it('filters by where, how fast, what kind and when', () => {
    expect(filterMistakes([game], { source: 'bot' })).toEqual([]);
    expect(filterMistakes([game], { speed: 'blitz', area: 'loose' })[0].slips).toHaveLength(1);
    expect(filterMistakes([game], { phase: 'middlegame' })[0].slips[0].key).toBe('fork');
    expect(filterMistakes([game], { area: 'convert' })).toEqual([]);
  });
  const full = (ply: number, more: object = {}) => ({ ply, key: 'hang', phase: 'middlegame' as const, fen: `f${ply}`, played: 'a2a3', line: ['a2a4'], ...more });
  it('puts your weak spot first, then the newest, and leaves out what is fixed or has no position', () => {
    const a: MistakeGame = { ...game, key: 'a', slips: [full(1, { key: 'generic', phase: 'endgame' }), full(3, { fixed: true }), { ply: 5, key: 'hang', phase: 'opening' }] };
    const b: MistakeGame = { ...game, key: 'b', slips: [full(7)] };
    expect(toFix([a, b]).map((x) => x.slip.ply)).toEqual([1, 7]);
    expect(toFix([a, b], 'loose').map((x) => x.slip.ply)).toEqual([7, 1]);
  });
  it('finds the move that let a win go: the last mistake while still winning, for either colour', () => {
    const w: MistakeGame = { ...game, key: 'w', lostWin: true, slips: [full(10, { score: { cp: 900 } }), full(20, { score: { cp: 700 } }), full(30, { score: { cp: 0 } })] };
    const b: MistakeGame = { ...game, key: 'b', you: 'b', lostWin: true, slips: [full(11, { score: { mate: -3 }, fixed: true })] };
    const none: MistakeGame = { ...game, key: 'n', lostWin: true, slips: [full(12, { score: { cp: 100 } })] };
    expect(letGo([b, w, none, { ...w, key: 'x', lostWin: false }]).map((x) => [x.key, x.slip.ply])).toEqual([['w', 20], ['b', 11]]);
  });
  it('reads a time control', () => {
    expect([speedOf('60+0'), speedOf('180+2'), speedOf('10+0', true), speedOf('-')]).toEqual(['bullet', 'blitz', 'rapid', undefined]);
  });
  it('keeps the position and the better line with each mistake of yours', () => {
    const line = (uci: string, cp: number) => ({ score: { cp }, lines: [{ uci, pv: [uci], score: { cp } }] });
    const found = readScan(['e2e4', 'd7d5', 'g1f3', 'd5e4'], 'w', [line('e2e4', 20), line('d7d5', 20), line('e4d5', 40), line('d5e4', -400), line('f3g5', -400)]);
    expect(found.slips).toHaveLength(1);
    expect(found.slips[0]).toMatchObject({ ply: 2, played: 'g1f3', line: ['e4d5'], piece: 'p' });
  });
});
