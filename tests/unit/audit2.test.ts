import { describe, expect, it } from 'vitest';
import { merge } from '../../src/sync/merge';
import { EMPTY } from '../../src/sync/merge';
import { summariseWeek } from '../../src/progress/weekly';

describe('audit fixes', () => {
  it('merges ties the same way in either order', () => {
    const a = { ...EMPTY, openingRep: [{ famId: 'x', addedAt: '1', side: 'w' }], rating: { key: 'main', readAt: '1', rapid: 900 } };
    const b = { ...EMPTY, openingRep: [{ famId: 'x', addedAt: '1', side: 'b' }], rating: { key: 'main', readAt: '1', rapid: 800 } };
    expect(merge(a as never, b as never)).toEqual(merge(b as never, a as never));
  });
  it('leaves hinted and replayed puzzles out of weekly accuracy', () => {
    const row = (puzzleId: string, extra: object) => ({ puzzleId, at: '2027-01-01T12:00:00Z', correct: false, ...extra });
    const log = [...[1, 2, 3, 4, 5].map((i) => row(`p${i}`, { correct: true })), row('r', { review: true }), row('h', { outcome: 'assisted' })];
    expect(summariseWeek(['2027-01-01'], [], log as never, []).accNow).toBe(100);
  });
});

describe('coach solve step', () => {
  it('is done only by puzzles of the set theme', async () => {
    const { doneSteps } = await import('../../src/coach/steps');
    const base = { lessons: 0, puzzles: 0, reviews: 0, games: 0, themes: {} };
    const plan = { date: 'd', level: 2, focus: null, ticked: [], base, steps: [{ kind: 'solve', to: '/', what: 'defensiveMove', need: 5 }] };
    expect(doneSteps(plan as never, { ...base, puzzles: 9, themes: { mate: 9 } })).toEqual([false]);
    expect(doneSteps(plan as never, { ...base, puzzles: 5, themes: { defensiveMove: 5 } })).toEqual([true]);
  });
});
