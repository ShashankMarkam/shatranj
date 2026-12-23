import { describe, expect, it } from 'vitest';
import { levelForSelf, ratingOfLevel } from '../../src/rating/self';
import { START_RATING, startRating } from '../../src/puzzles/rating';

describe('someone new to chess', () => {
  it('starts at Level 1 with puzzles well below the usual start', () => {
    const r = ratingOfLevel(1);
    expect(levelForSelf(r, 'other')).toBe(1);
    expect(startRating(1, r)).toBeLessThan(START_RATING / 2);
  });
});
