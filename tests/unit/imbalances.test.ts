import { describe, expect, it } from 'vitest';
import { readImbalances } from '../../src/chess/imbalances';

const found = (fen: string, key: string, side: 'w' | 'b') => readImbalances(fen).some((f) => f.key === key && f.side === side);

describe('readImbalances', () => {
  it('finds nothing in the starting position', () => {
    expect(readImbalances('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1')).toEqual([]);
  });
  it('counts material', () => {
    expect(readImbalances('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPP1/RNBQKBNR w KQkq - 0 1')).toContainEqual({ id: 'material', side: 'b', key: 'imb.say.material', params: { count: 1 } });
  });
  it('sees the bishop pair', () => {
    expect(found('4k3/8/8/8/8/2nb4/8/2B1KB2 w - - 0 1', 'imb.say.bishopPair', 'w')).toBe(true);
  });
  it('sees a passed pawn and the lone pawn as a target', () => {
    const fen = '4k3/8/8/3P4/8/8/8/4K3 w - - 0 1';
    expect(found(fen, 'imb.say.passed', 'w')).toBe(true);
    expect(found(fen, 'imb.say.isolated', 'b')).toBe(true);
  });
  it('sees doubled pawns as a target', () => {
    expect(found('4k3/8/8/8/8/2P5/2P5/4K3 w - - 0 1', 'imb.say.doubled', 'b')).toBe(true);
  });
  it('sees a rook on an open file', () => {
    expect(found('4k3/8/8/8/8/8/8/R3K3 w - - 0 1', 'imb.say.file', 'w')).toBe(true);
  });
  it('sees a knight outpost only when no pawn can chase it', () => {
    expect(found('4k3/8/8/3N4/8/8/8/4K3 w - - 0 1', 'imb.say.outpost', 'w')).toBe(true);
    expect(found('4k3/2p1p3/8/3N4/8/8/8/4K3 w - - 0 1', 'imb.say.outpost', 'w')).toBe(false);
  });
  it('sees a lead in development, and only early in the game', () => {
    expect(found('rnbqkbnr/pppppppp/8/8/8/2NBBN2/PPPPPPPP/R2QK2R w KQkq - 0 5', 'imb.say.development', 'w')).toBe(true);
    expect(found('rnbqkbnr/pppppppp/8/8/8/2NBBN2/PPPPPPPP/R2QK2R w KQkq - 0 30', 'imb.say.development', 'w')).toBe(false);
  });
  it('sees space from pawns on the other half', () => {
    expect(found('rnbqkbnr/ppp1pppp/8/3pP3/8/8/PPPP1PPP/RNBQKBNR b KQkq - 0 2', 'imb.say.space', 'w')).toBe(true);
  });
  it('does not call a passed runner space', () => {
    expect(found('5k2/8/8/8/4K3/1B6/p7/3b4 w - - 0 1', 'imb.say.space', 'b')).toBe(false);
  });
  it('sees a king with little cover, or stuck in the centre, when the other side has a queen', () => {
    expect(found('r1bq1rk1/ppp2p2/8/8/8/8/PPPPPPPP/RNBQKBNR w KQ - 0 10', 'imb.say.kingCover', 'w')).toBe(true);
    expect(found('r1bqkb1r/pppp1ppp/8/8/8/8/PPPP1PPP/RNBQKBNR w KQkq - 0 8', 'imb.say.kingCentre', 'w')).toBe(true);
    expect(found('r1bq1rk1/ppp2p2/8/8/8/8/PPPPPPPP/RNB1KBNR w KQ - 0 10', 'imb.say.kingCover', 'w')).toBe(false);
  });
});

describe('readImbalances squares', () => {
  it('names the squares each reading is about', () => {
    // White rook alone on the open d-file; black has an isolated pawn on a7.
    const r = readImbalances('4k3/p7/8/8/8/8/8/3RK3 w - - 0 1');
    const file = r.find((f) => f.key === 'imb.say.file');
    expect(file?.squares).toHaveLength(8);
    expect(file?.squares).toContain('d4');
    expect(r.find((f) => f.key === 'imb.say.isolated')?.squares).toEqual(['a7']);
  });
});
