import { describe, expect, it } from 'vitest';
import { missedIds, MISSED_LIMIT } from '../../src/puzzles/missed';
import { dayHash, pickDaily } from '../../src/puzzles/daily';
import { isAppKey, resetConfirmed } from '../../src/progress/reset';
import type { PuzzleItem } from '../../src/puzzles/store';

const row = (seq: number, puzzleId: string, correct: boolean, at = `2026-12-${String(10 + seq).padStart(2, '0')}T10:00:00Z`) => ({ seq, puzzleId, correct, at });

describe('missed puzzles', () => {
  it('lists puzzles whose latest attempt was wrong, newest miss first', () => {
    expect(missedIds([row(1, 'a', false), row(2, 'b', false), row(3, 'c', true)])).toEqual(['b', 'a']);
  });
  it('drops a puzzle once it is solved later', () => {
    expect(missedIds([row(1, 'a', false), row(2, 'a', true)])).toEqual([]);
  });
  it('a puzzle missed again moves to the top and is listed once', () => {
    expect(missedIds([row(1, 'a', false), row(2, 'b', false), row(3, 'a', false)])).toEqual(['a', 'b']);
  });
  it('keeps only the last 30', () => {
    const log = Array.from({ length: 40 }, (_, i) => row(i + 1, `p${i}`, false, `2026-11-01T00:00:${String(i).padStart(2, '0')}Z`));
    const ids = missedIds(log);
    expect(ids).toHaveLength(MISSED_LIMIT);
    expect(ids[0]).toBe('p39');
  });
  it('uses the save order when two attempts share a time', () => {
    expect(missedIds([row(1, 'a', true, 'T'), row(2, 'a', false, 'T')])).toEqual(['a']);
    expect(missedIds([row(1, 'a', false, 'T'), row(2, 'a', true, 'T')])).toEqual([]);
  });
});

const pool: PuzzleItem[] = Array.from({ length: 50 }, (_, i) => ({ id: `Z${String(i).padStart(2, '0')}`, fen: String(i), solution: [], rating: 800, themes: [], popularity: 1, nbPlays: 1, gameUrl: '' }));
describe('daily puzzle', () => {
  it('is the same for one date whatever the pool order, and usually differs between dates', () => {
    const a = pickDaily(pool, '2026-12-11');
    expect(pickDaily([...pool].reverse(), '2026-12-11')?.id).toBe(a?.id);
    const ids = new Set(Array.from({ length: 10 }, (_, d) => pickDaily(pool, `2026-12-${String(d + 1).padStart(2, '0')}`)?.id));
    expect(ids.size).toBeGreaterThan(5);
  });
  it('handles an empty pool', () => {
    expect(pickDaily([], '2026-12-11')).toBeNull();
    expect(dayHash('x')).toBeGreaterThanOrEqual(0);
  });
});

describe('reset', () => {
  it('needs the exact word RESET', () => {
    expect(resetConfirmed('RESET')).toBe(true);
    expect(resetConfirmed('  RESET ')).toBe(true);
    expect(resetConfirmed('reset')).toBe(false);
    expect(resetConfirmed('RESE')).toBe(false);
    expect(resetConfirmed('')).toBe(false);
  });
  it('clears only the app\'s own storage keys', () => {
    expect(['shatranj-shala.lang', 'shala-splash-seen', 'shatranj-debug-day-offset', 'shala-theme'].every(isAppKey)).toBe(true);
    expect(isAppKey('other-site-key')).toBe(false);
  });
});
