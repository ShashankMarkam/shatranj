import { describe, expect, it } from 'vitest';
import { monthCells } from '../../src/progress/week';

describe('the streak calendar', () => {
  it('starts each month under the right weekday, Monday first', () => {
    const dec = monthCells('2026-12'); // 1 December 2026 is a Tuesday
    expect(dec.slice(0, 2)).toEqual([null, '2026-12-01']);
    expect(dec.filter(Boolean)).toHaveLength(31);
    expect(monthCells('2026-02')[6]).toBe('2026-02-01'); // a Sunday
    expect(monthCells('2028-02').at(-1)).toBe('2028-02-29'); // leap year
    expect(monthCells('2027-02')[0]).toBe('2027-02-01'); // a Monday: no blanks
  });
});
