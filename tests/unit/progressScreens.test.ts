import { describe, expect, it } from 'vitest';
import { STAGES, stageOf, examNeeds, examPassed } from '../../src/progress/stages';
import { addMonths, goalProgress } from '../../src/progress/goal';
import { habitOf, lastSeven, summariseWeek } from '../../src/progress/weekly';

describe('stages', () => {
  it('maps ratings to the six stages', () => {
    expect(STAGES).toHaveLength(6);
    expect(stageOf(400).key).toBe('knight');
    expect(stageOf(1000).key).toBe('bishop');
    expect(stageOf(1799).key).toBe('rook');
    expect(stageOf(2299).key).toBe('king');
    expect(stageOf(2600).key).toBe('master');
  });
  it('needs a harder storm score and a bot at least as strong as the stage ceiling minus 300', () => {
    const n = examNeeds(stageOf(400));
    expect(n.storm).toBe(9);
    expect(n.botRating).toBe(800);
    expect(examNeeds(stageOf(1500)).storm).toBe(15);
    expect(examPassed(n, { storm: 9, calc: 3, botWin: true })).toBe(true);
    expect(examPassed(n, { storm: 8, calc: 3, botWin: true })).toBe(false);
    expect(examPassed(n, { storm: 9, calc: 2, botWin: true })).toBe(false);
    expect(examPassed(n, { storm: 9, calc: 3, botWin: false })).toBe(false);
  });
});

describe('goal', () => {
  it('adds months to a date', () => {
    expect(addMonths('2026-12-19', 6)).toBe('2027-06-19');
    expect(addMonths('2026-12-19', 3)).toBe('2027-03-19');
  });
  it('measures progress and whether it keeps pace with the time used', () => {
    const g = { target: 1000, by: '2027-06-19', from: 800, setOn: '2026-12-19' };
    expect(goalProgress(g, 900, new Date('2027-03-19T00:00:00')).pct).toBe(50);
    expect(goalProgress(g, 900, new Date('2027-03-19T00:00:00')).onTrack).toBe(true);
    expect(goalProgress(g, 810, new Date('2027-03-19T00:00:00')).onTrack).toBe(false);
    expect(goalProgress({ ...g, from: 1200 }, 1200, new Date()).pct).toBe(100);
  });
});

describe('weekly report', () => {
  it('lists seven dates ending today', () => {
    const d = lastSeven('2026-12-19');
    expect(d).toHaveLength(7);
    expect(d[0]).toBe('2026-12-13');
    expect(d[6]).toBe('2026-12-19');
  });
  it('counts practice days, lessons and accuracy, and picks one habit', () => {
    const dates = lastSeven('2026-12-19');
    const daily = [
      { date: '2026-12-18', xp: 40, lessons: 2, puzzles: 0, reviews: 0, goalMet: true },
      { date: '2026-12-19', xp: 20, lessons: 0, puzzles: 5, reviews: 0, goalMet: true },
    ];
    const log = [
      ...Array.from({ length: 5 }, (_, i) => ({ puzzleId: `a${i}`, at: '2026-12-18T10:00:00Z', correct: i < 4 })),
      ...Array.from({ length: 5 }, (_, i) => ({ puzzleId: `b${i}`, at: '2026-12-10T10:00:00Z', correct: i < 2 })),
    ];
    const s = summariseWeek(dates, daily as never, log as never, []);
    expect(s.lessons).toBe(2);
    expect(s.puzzles).toBe(5);
    expect(s.accNow).toBe(80);
    expect(s.accBefore).toBe(40);
    expect(habitOf(s)).toBe('steady');
    expect(habitOf({ ...s, days: 0 })).toBe('start');
    expect(habitOf({ ...s, accNow: 40 })).toBe('slow');
    expect(habitOf({ ...s, games: 4, wins: 1 })).toBe('check');
  });
});
