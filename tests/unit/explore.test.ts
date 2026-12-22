import { describe, expect, it } from 'vitest';
import { sanAt, tallyNext, uciOf } from '../../src/openings/explore';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
describe('opening explorer', () => {
  it('counts only games that began with the same moves', () => {
    const games = [
      { moves: ['e4', 'e5', 'Nf3'], result: '1-0' as const },
      { moves: ['e4', 'e5', 'Nc3'], result: '0-1' as const },
      { moves: ['e4', 'e5', 'Nf3'], result: '1/2-1/2' as const },
      { moves: ['d4', 'e5', 'Nf3'], result: '1-0' as const },
      { moves: ['e4', 'e5'], result: '1-0' as const },
    ];
    expect(Object.fromEntries(tallyNext(games, ['e4', 'e5']))).toEqual({ Nf3: { white: 1, draw: 1, black: 0 }, Nc3: { white: 0, draw: 0, black: 1 } });
  });
  it('turns moves into names and back, and refuses illegal ones', () => {
    expect(sanAt(START, 'g1f3')).toBe('Nf3');
    expect(uciOf(START, 'Nf3')).toBe('g1f3');
    expect(sanAt(START, 'e2e5')).toBeNull();
    expect(uciOf(START, 'Ke2')).toBeNull();
  });
});
