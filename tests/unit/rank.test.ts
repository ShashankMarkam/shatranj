import { describe, expect, it } from 'vitest';
import { rankOf } from '../../src/progress/rank';

describe('rankOf', () => {
  it('starts as Pyada and climbs at the XP steps, with progress to the next rank', () => {
    expect(rankOf(0)).toEqual({ index: 0, pct: 0 });
    expect(rankOf(150)).toEqual({ index: 0, pct: 50 });
    expect(rankOf(300)).toEqual({ index: 1, pct: 0 });
    expect(rankOf(2499).index).toBe(2);
    expect(rankOf(10000)).toEqual({ index: 5, pct: 100 });
    expect(rankOf(99999).index).toBe(5);
  });
});
