import { describe, expect, it } from 'vitest';
import { START } from '../../src/chess/parseInput';
import { EMPTY_KINGS, cellsOf, fenOf, problemWith } from '../../src/chess/editor';

const all = { K: true, Q: true, k: true, q: true };
describe('board editor', () => {
  it('round-trips the start position', () => {
    expect(fenOf(cellsOf(START), 'w', all)).toBe(START);
  });
  it('drops castling rights whose king or rook has moved', () => {
    const c = cellsOf(START);
    c[63] = ''; // h1 rook gone
    expect(fenOf(c, 'b', all)).toBe('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBN1 b Qkq - 0 1');
  });
  it('finds what is wrong with a position', () => {
    expect(problemWith(EMPTY_KINGS)).toBeNull();
    expect(problemWith('8/8/8/8/8/8/8/4K3 w - - 0 1')).toBe('kings');
    expect(problemWith('P3k3/8/8/8/8/8/8/4K3 w - - 0 1')).toBe('pawns');
    expect(problemWith('4k3/8/8/8/8/8/4R3/4K3 w - - 0 1')).toBe('check');
  });
});
