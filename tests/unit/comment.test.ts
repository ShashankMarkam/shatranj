import { describe, expect, it } from 'vitest';
import { seeMove } from '../../src/chess/comment';
import { stakes, START } from '../../src/live/glicko';

const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

describe('what Sheru sees in a move', () => {
  it('names the plain ideas', () => {
    expect(seeMove(START_FEN, 'e2e4')?.did).toBe('centre');
    expect(seeMove(START_FEN, 'g1f3')?.did).toBe('develop');
    expect(seeMove(START_FEN, 'a2a3')?.did).toBe('plain');
    expect(seeMove(START_FEN, 'e2e5')).toBeNull();
  });
  it('spots castling, checkmate and captures', () => {
    expect(seeMove('4k3/8/8/8/8/8/8/4K2R w K - 0 1', 'e1g1')?.did).toBe('castle');
    expect(seeMove('6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1', 'a1a8')?.did).toBe('mate');
    expect(seeMove('4k3/8/8/3p4/4P3/8/8/4K3 w - - 0 1', 'e4d5')).toMatchObject({ did: 'capture', taken: 'p' });
  });
  it('warns only about a real threat', () => {
    // a pawn attacks a knight
    expect(seeMove('4k3/8/8/4n3/8/3P4/8/4K3 w - - 0 1', 'd3d4')?.threat).toEqual({ target: 'n', square: 'e5' });
    // a rook "attacks" a defended knight: no threat
    expect(seeMove('4k3/8/3p4/4n3/8/8/8/R3K3 w - - 0 1', 'a1a5')?.threat).toBeUndefined();
  });
});

describe('what a rated game is worth', () => {
  it('is even for equal players, and beating a stronger player pays more', () => {
    const a = { rating: 1500, rd: 80, vol: 0.06 };
    const s = stakes(a, a);
    expect(s.w.win).toBeGreaterThan(0);
    expect(s.w.draw).toBe(0);
    expect(s.w.loss).toBe(-s.w.win);
    expect(stakes(a, { ...a, rating: 1800 }).w.win).toBeGreaterThan(s.w.win);
    expect(stakes(START, START).b.win).toBeGreaterThan(0);
  });
});
