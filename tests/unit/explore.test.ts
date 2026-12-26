import { describe, expect, it } from 'vitest';
import { newPart, sanAt, tallyNext } from '../../src/openings/explore';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
describe('opening explorer', () => {
  it('counts only games that began with the same moves', () => {
    const games = [
      { moves: ['e2e4', 'e7e5', 'g1f3'], result: '1-0' as const },
      { moves: ['e2e4', 'e7e5', 'b1c3'], result: '0-1' as const },
      { moves: ['e2e4', 'e7e5', 'g1f3'], result: '1/2-1/2' as const },
      { moves: ['d2d4', 'e7e5', 'g1f3'], result: '1-0' as const },
      { moves: ['e2e4', 'e7e5'], result: '1-0' as const },
    ];
    expect(Object.fromEntries(tallyNext(games, ['e2e4', 'e7e5']))).toEqual({ g1f3: { white: 1, draw: 1, black: 0 }, b1c3: { white: 0, draw: 0, black: 1 } });
  });
  it('leaves out the part of a name the heading already says', () => {
    expect(newPart("King's Gambit Declined: Classical Variation", "King's Gambit")).toBe('Declined: Classical Variation');
    expect(newPart('Ruy Lopez: Closed, Breyer Defense', 'Ruy Lopez: Closed')).toBe('Breyer Defense');
    expect(newPart('Ruy Lopez: Closed', 'Ruy Lopez: Morphy Defense')).toBe('Closed');
    expect(newPart('Ruy Lopez', 'Ruy Lopez')).toBe('');
    expect(newPart('Ruy Lopez', "King's Knight Opening: Normal Variation")).toBe('Ruy Lopez');
    expect(newPart('Ruy Lopez', null)).toBe('Ruy Lopez');
  });
  it('names moves, and refuses illegal ones', () => {
    expect(sanAt(START, 'g1f3')).toBe('Nf3');
    expect(sanAt(START, 'e2e5')).toBeNull();
  });
});
