import { describe, expect, it } from 'vitest';
import { repertoireMove } from '../../src/engine/botGame';
import { sheruLevel, sheruRating } from '../../src/engine/bots';

describe('Sheru as an opponent', () => {
  it('has 25 levels from 400 to 2800', () => {
    expect([sheruRating(1), sheruRating(25), sheruRating(99)]).toEqual([400, 2800, 2800]);
    expect([sheruLevel(400), sheruLevel(1140), sheruLevel(100)]).toEqual([1, 8, 1]);
  });
  it('follows your opening lines and stops when the game leaves them', () => {
    const lines = [['e2e4', 'c7c5', 'g1f3'], ['e2e4', 'e7e5']];
    expect(repertoireMove(lines, ['e2e4'], () => 0)).toBe('c7c5');
    expect(repertoireMove(lines, ['e2e4'], () => 0.9)).toBe('e7e5');
    expect(repertoireMove(lines, ['d2d4'], () => 0)).toBeNull();
    expect(repertoireMove(lines, ['e2e4', 'e7e5'], () => 0)).toBeNull();
  });
});
