import { describe, expect, it } from 'vitest';
import { nextStreak } from '../../src/progress/streak';
import { STAMPS, STAMP_IDS, type StampSnapshot } from '../../src/stamps/catalog';

const none: StampSnapshot = { lessons: 0, perfectLessons: 0, bestStreak: 0, xp: 0, ratingImported: false };
const earnedWith = (s: Partial<StampSnapshot>) =>
  STAMPS.filter((d) => d.earned?.({ ...none, ...s })).map((d) => d.id);

describe('nextStreak', () => {
  it('starts at 1', () => expect(nextStreak(undefined, '2026-12-10')).toEqual({ current: 1, best: 1, lastActiveDate: '2026-12-10', freezes: 0, freezeUsedDates: [] }));
  it('does not count a second lesson on the same day', () => {
    const prev = { current: 4, best: 4, lastActiveDate: '2026-12-10', freezes: 0, freezeUsedDates: [] };
    expect(nextStreak(prev, '2026-12-10').current).toBe(4);
  });
  it('adds one for the next day, across a month end', () => {
    expect(nextStreak({ current: 2, best: 5, lastActiveDate: '2026-11-30' }, '2026-12-01')).toEqual({ current: 3, best: 5, lastActiveDate: '2026-12-01', freezes: 0, freezeUsedDates: [] });
  });
  it('restarts after a missed day but keeps the best', () => {
    expect(nextStreak({ current: 9, best: 9, lastActiveDate: '2026-12-01' }, '2026-12-05')).toEqual({ current: 1, best: 9, lastActiveDate: '2026-12-05', freezes: 0, freezeUsedDates: [] });
  });
});

describe('stamp catalog', () => {
  it('has unique ids', () => expect(new Set(STAMP_IDS).size).toBe(STAMP_IDS.length));
  it('earns nothing with no progress', () => expect(earnedWith({})).toEqual([]));
  it('earns the first lesson stamp after one lesson', () => expect(earnedWith({ lessons: 1 })).toEqual(['first-lesson']));
  it('earns perfect, streak and xp stamps from their own numbers', () => {
    expect(earnedWith({ perfectLessons: 1 })).toEqual(['perfect-lesson']);
    expect(earnedWith({ bestStreak: 7 })).toEqual(['streak-3', 'streak-7']);
    expect(earnedWith({ xp: 100 })).toEqual(['xp-100']);
    expect(earnedWith({ ratingImported: true })).toEqual(['rating-imported']);
  });
  it('never auto-earns stamps that need unbuilt features', () => {
    const everything: StampSnapshot = { lessons: 999, perfectLessons: 999, bestStreak: 999, xp: 99999, ratingImported: true };
    for (const d of STAMPS.filter((s) => s.soon)) expect(d.earned?.(everything)).toBeUndefined();
  });
});
