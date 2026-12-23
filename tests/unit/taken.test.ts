import { describe, expect, it } from 'vitest';
import { taken } from '../../src/chess/taken';

describe('captured pieces', () => {
  it('shows nothing at the start', () => {
    expect(taken('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 'w')).toEqual({ pieces: [], lead: 0 });
  });
  it('lists what each side took and who is ahead', () => {
    const fen = 'r1bqkb1r/ppp2ppp/8/3n4/8/8/PPPP1PPP/RNBQK2R w KQkq - 0 1'; // white took a knight and two pawns, black took a bishop, a knight and a pawn
    expect(taken(fen, 'w')).toEqual({ pieces: ['p', 'p', 'n'], lead: -2 });
    expect(taken(fen, 'b')).toEqual({ pieces: ['p', 'n', 'b'], lead: 2 });
  });
  it('does not count a promoted pawn as captured', () => {
    expect(taken('4k3/8/8/8/8/8/PPPPPPPP/RNBQKBNR b KQ - 0 1'.replace('4k3', 'qq2k3'), 'w').pieces.filter((p) => p === 'p')).toHaveLength(7);
  });
});
