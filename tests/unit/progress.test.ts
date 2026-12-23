import { describe, expect, it } from 'vitest';
import { daysBetween, displayStreak, nextStreak, streakAtRisk, type StreakState } from '../../src/progress/streak';
import { localDate } from '../../src/progress/dates';
import { earnedLevels, currentUnitId, testOutSet, unitStatuses, type UnitFacts } from '../../src/progress/unlocks';
import { buildUnitTest, passMark, scoreTest, TEST_SIZE } from '../../src/progress/unitTest';
import { canStartLesson } from '../../src/progress/hearts';
import { ALL_UNITS, LEVELS, MAX_GUIDED_LEVEL } from '../../src/content/levels';
import type { Exercise } from '../../src/chess/exercise/types';

const st = (o: Partial<StreakState>): StreakState => ({ current: 0, best: 0, lastActiveDate: null, freezes: 0, freezeUsedDates: [], ...o });

describe('streak rules', () => {
  it('same-day repeat changes nothing', () => {
    const prev = st({ current: 3, best: 3, lastActiveDate: '2026-12-10', freezes: 1 });
    expect(nextStreak(prev, '2026-12-10')).toEqual(prev);
  });
  it('next day adds one', () => {
    expect(nextStreak(st({ current: 3, best: 3, lastActiveDate: '2026-12-09' }), '2026-12-10').current).toBe(4);
  });
  it('one missed day without a freeze resets to 1 and keeps the best', () => {
    const n = nextStreak(st({ current: 5, best: 8, lastActiveDate: '2026-12-08' }), '2026-12-10');
    expect(n).toMatchObject({ current: 1, best: 8, freezes: 0 });
  });
  it('one missed day with a freeze uses it, records the date and still adds only one', () => {
    const n = nextStreak(st({ current: 5, best: 5, lastActiveDate: '2026-12-08', freezes: 1 }), '2026-12-10');
    expect(n).toMatchObject({ current: 6, freezes: 0, freezeUsedDates: ['2026-12-09'] });
  });
  it('two missed days reset even with freezes', () => {
    const n = nextStreak(st({ current: 5, best: 5, lastActiveDate: '2026-12-07', freezes: 2 }), '2026-12-10');
    expect(n).toMatchObject({ current: 1, freezes: 2 });
  });
  it('earns one freeze on reaching a multiple of 7, capped at 2, and not twice in a day', () => {
    const a = nextStreak(st({ current: 6, best: 6, lastActiveDate: '2026-12-09' }), '2026-12-10');
    expect(a).toMatchObject({ current: 7, freezes: 1 });
    expect(nextStreak(a, '2026-12-10').freezes).toBe(1);
    const capped = nextStreak(st({ current: 13, best: 13, lastActiveDate: '2026-12-09', freezes: 2 }), '2026-12-10');
    expect(capped).toMatchObject({ current: 14, freezes: 2 });
  });
  it('crossing midnight IST: 23:30 and 00:30 India time are two different days', () => {
    const before = localDate(new Date('2026-12-09T18:00:00Z'), 'Asia/Kolkata'); // 23:30 IST on the 9th
    const after = localDate(new Date('2026-12-09T19:00:00Z'), 'Asia/Kolkata'); // 00:30 IST on the 10th
    expect([before, after]).toEqual(['2026-12-09', '2026-12-10']);
    const day1 = nextStreak(undefined, before);
    expect(nextStreak(day1, after).current).toBe(2);
  });
  it('a changed time zone (date goes backwards) does not crash or lose the streak', () => {
    const prev = st({ current: 4, best: 4, lastActiveDate: '2026-12-10' });
    const n = nextStreak(prev, '2026-12-09');
    expect(n.current).toBe(4);
    expect(displayStreak(prev, '2026-12-09')).toBe(4);
  });
  it('daysBetween handles month and year ends', () => {
    expect(daysBetween('2026-12-31', '2027-01-01')).toBe(1);
    expect(daysBetween('2026-02-28', '2026-03-01')).toBe(1);
    expect(daysBetween('2026-12-10', '2026-12-08')).toBe(-2);
  });
});

describe('displayStreak', () => {
  const s = st({ current: 6, best: 6, lastActiveDate: '2026-12-10' });
  it('shows the streak today and tomorrow', () => {
    expect(displayStreak(s, '2026-12-10')).toBe(6);
    expect(displayStreak(s, '2026-12-11')).toBe(6);
  });
  it('shows 0 after a missed day with no freeze, or two missed days', () => {
    expect(displayStreak(s, '2026-12-12')).toBe(0);
    expect(displayStreak({ ...s, freezes: 2 }, '2026-12-13')).toBe(0);
  });
  it('keeps showing it when a freeze will cover one missed day', () => {
    expect(displayStreak({ ...s, freezes: 1 }, '2026-12-12')).toBe(6);
  });
  it('is 0 with no activity ever, and flags "at risk" only while alive and not yet played today', () => {
    expect(displayStreak(undefined, '2026-12-10')).toBe(0);
    expect(streakAtRisk(s, '2026-12-11')).toBe(true);
    expect(streakAtRisk(s, '2026-12-10')).toBe(false);
    expect(streakAtRisk(s, '2026-12-12')).toBe(false);
  });
});

const facts = (o: Partial<{ lessons: string[]; passed: string[]; out: string[] }> = {}): UnitFacts => ({
  completedLessons: new Set(o.lessons ?? []),
  testPassed: new Set(o.passed ?? []),
  testedOut: new Set(o.out ?? []),
});
const L1 = ALL_UNITS.filter((u) => u.level === 1);

describe('unit unlocks', () => {
  it('opens only unit 1 of the start level', () => {
    const s = unitStatuses(ALL_UNITS, facts(), 1);
    expect(s.get('L1-U01')).toBe('open');
    expect(s.get('L1-U02')).toBe('locked');
    expect(s.get('L2-U01')).toBe('locked');
  });
  it('treats a missing start level as level 1', () => {
    expect(unitStatuses(ALL_UNITS, facts(), null).get('L1-U01')).toBe('open');
  });
  it('finishing all five lessons marks a unit done and opens the next', () => {
    const s = unitStatuses(ALL_UNITS, facts({ lessons: L1[0].lessonIds }), 1);
    expect(s.get('L1-U01')).toBe('done');
    expect(s.get('L1-U02')).toBe('open');
    expect(s.get('L1-U03')).toBe('locked');
  });
  it('four of five lessons is not enough', () => {
    expect(unitStatuses(ALL_UNITS, facts({ lessons: L1[0].lessonIds.slice(0, 4) }), 1).get('L1-U02')).toBe('locked');
  });
  it('passing the unit test marks it done even with no lessons', () => {
    const s = unitStatuses(ALL_UNITS, facts({ passed: ['L1-U01'] }), 1);
    expect(s.get('L1-U01')).toBe('done');
    expect(s.get('L1-U02')).toBe('open');
  });
  it('a test-out opens the unit after it', () => {
    const s = unitStatuses(ALL_UNITS, facts({ out: testOutSet(L1[3], ALL_UNITS) }), 1);
    expect(['L1-U01', 'L1-U02', 'L1-U03', 'L1-U04'].map((id) => s.get(id))).toEqual(['testedOut', 'testedOut', 'testedOut', 'testedOut']);
    expect(s.get('L1-U05')).toBe('open');
  });
  it('the first unit of the next level opens when the last unit of the level is finished', () => {
    const s = unitStatuses(ALL_UNITS, facts({ out: L1.map((u) => u.id) }), 1);
    expect(s.get('L2-U01')).toBe('open');
  });
  it('starting at level 3: earlier levels stay open for review, unit 1 of level 3 is open, level 2 does not gate it', () => {
    const s = unitStatuses(ALL_UNITS, facts(), 3);
    expect(s.get('L1-U01')).toBe('open');
    expect(s.get('L2-U07')).toBe('open');
    expect(s.get('L3-U01')).toBe('open');
    expect(s.get('L3-U02')).toBe('locked');
  });
  it('picks the current unit and ignores review units below the start level', () => {
    const s = unitStatuses(ALL_UNITS, facts(), 3);
    expect(currentUnitId(ALL_UNITS, s, 3)).toBe('L3-U01');
  });
  it('earns a level badge only when every unit in it is finished', () => {
    const none = unitStatuses(ALL_UNITS, facts(), 1);
    expect(earnedLevels(ALL_UNITS, none)).toEqual([]);
    const all = unitStatuses(ALL_UNITS, facts({ out: L1.map((u) => u.id) }), 1);
    expect(earnedLevels(ALL_UNITS, all)).toEqual([1]);
    expect(LEVELS.filter((l) => l.units.length === 0).every((l) => !earnedLevels(ALL_UNITS, all).includes(l.id))).toBe(true);
  });
  it('progress saved before Levels 4 to 7 had lessons carries on', () => {
    const upTo3 = new Set(ALL_UNITS.filter((u) => u.level <= 3).flatMap((u) => u.lessonIds));
    const saved = (level: number, done: Set<string>) => unitStatuses(ALL_UNITS, { completedLessons: done, testPassed: new Set(), testedOut: new Set() }, Math.min(level, MAX_GUIDED_LEVEL));
    expect(currentUnitId(ALL_UNITS, saved(3, upTo3), 3)).toBe('L4-U01'); // finished the old course
    expect(earnedLevels(ALL_UNITS, saved(3, upTo3))).toEqual([1, 2, 3]);
    const strong = saved(6, new Set(['L3-U01-01'])); // was held at Level 3, now starts at the right level with the rest open
    expect(currentUnitId(ALL_UNITS, strong, 6)).toBe('L6-U01');
    expect(strong.get('L3-U02')).toBe('open');
    expect(currentUnitId(ALL_UNITS, saved(9, new Set()), MAX_GUIDED_LEVEL)).toBe('L7-U01');
  });

  it('testOutSet is the unit and every earlier unit in its level only', () => {
    expect(testOutSet(ALL_UNITS.find((u) => u.id === 'L2-U03')!, ALL_UNITS)).toEqual(['L2-U01', 'L2-U02', 'L2-U03']);
  });
});

describe('unit test', () => {
  it('passes at 8 of 10 and counts only first-try answers', () => {
    expect(passMark(10)).toBe(8);
    expect(scoreTest([...Array(8).fill(true), false, false])).toEqual({ score: 8, total: 10, passed: true });
    expect(scoreTest([...Array(7).fill(true), false, false, false]).passed).toBe(false);
    expect(scoreTest([]).passed).toBe(false);
  });
  it('a shorter test keeps the same 80% rule', () => {
    expect(passMark(5)).toBe(4);
    expect(passMark(3)).toBe(3);
  });
  const ex = (id: string): Exercise => ({ id, type: 'makeMove', fen: '4k3/8/8/8/8/8/8/4K2R w - - 0 1', goal: 'specific', correct: ['h1h8'], promptKey: 'p', explainKey: 'e' });
  const pool = Array.from({ length: 30 }, (_, i) => ({ id: `P${i}`, fen: '4k3/8/8/8/8/8/8/4K2R w - - 0 1', solution: ['h1h8'] }));
  let seed = 1;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  it('uses lesson exercises first and tops up with puzzles to ten', () => {
    const t = buildUnitTest([ex('a'), ex('b'), ex('c')], pool, rand);
    expect(t).toHaveLength(TEST_SIZE);
    expect(new Set(t.map((e) => e.id)).size).toBe(TEST_SIZE);
    expect(t.filter((e) => e.type === 'puzzle')).toHaveLength(7);
  });
  it('caps lesson questions at ten and works with an empty pool', () => {
    expect(buildUnitTest(Array.from({ length: 14 }, (_, i) => ex(`x${i}`)), [], rand)).toHaveLength(10);
    expect(buildUnitTest([ex('a')], [], rand)).toHaveLength(1);
  });
  it('is repeatable with the same random source', () => {
    const mk = () => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
    expect(buildUnitTest([ex('a')], pool, mk()).map((e) => e.id)).toEqual(buildUnitTest([ex('a')], pool, mk()).map((e) => e.id));
  });
});

describe('hearts', () => {
  it('always lets you start a lesson in v1', () => expect(canStartLesson()).toBe(true));
});
