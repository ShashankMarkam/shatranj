import { describe, expect, it } from 'vitest';
import { parseTyped, piecesBySide } from '../../src/chess/typed';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

describe('typed moves', () => {
  it('reads SAN, lower-case slips and from-to moves', () => {
    expect(parseTyped(START, 'Nf3')).toBe('g1f3');
    expect(parseTyped(START, 'nf3')).toBe('g1f3');
    expect(parseTyped(START, 'e4')).toBe('e2e4');
    expect(parseTyped(START, 'e2e4')).toBe('e2e4');
  });
  it('refuses illegal or empty input', () => {
    expect(parseTyped(START, 'Ke3')).toBeNull();
    expect(parseTyped(START, '   ')).toBeNull();
    expect(parseTyped(START, 'e5')).toBeNull();
  });
  it('lists every piece, king first', () => {
    const by = piecesBySide(START);
    expect(by.w).toHaveLength(16);
    expect(by.w[0]).toEqual({ type: 'k', square: 'e1' });
    expect(by.b[1]).toEqual({ type: 'q', square: 'd8' });
  });
});
