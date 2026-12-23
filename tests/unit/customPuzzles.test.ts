import { describe, expect, it } from 'vitest';
import { pickCustom } from '../../src/puzzles/custom';
import type { PuzzleItem } from '../../src/puzzles/store';

const p = (id: string, rating: number): PuzzleItem => ({ id, rating, fen: '', solution: [], themes: [], popularity: 0, nbPlays: 0, gameUrl: '' });
const pool = [p('a', 900), p('b', 1500), p('c', 1100), p('c', 1100), p('d', 1000)];
const set = { themes: ['fork'], from: 900, to: 1200, missed: false };

describe('your own puzzle set', () => {
  it('keeps the rating range, drops repeats and serves the easiest first', () => {
    expect(pickCustom(pool, set, new Set(), new Set()).map((x) => x.id)).toEqual(['a', 'd', 'c']);
  });
  it('prefers unsolved puzzles and can keep to the missed ones', () => {
    expect(pickCustom(pool, set, new Set(['a']), new Set(), () => 0.5, 2).map((x) => x.id)).toEqual(['d', 'c']);
    expect(pickCustom(pool, { ...set, missed: true }, new Set(), new Set(['c'])).map((x) => x.id)).toEqual(['c']);
  });
});
