import { describe, expect, it } from 'vitest';
import { localDate } from '../../src/progress/dates';

describe('localDate', () => {
  it('uses the local date in India, not UTC (00:30 IST is still the previous day in UTC)', () => {
    const at = new Date('2026-12-08T19:00:00Z'); // 00:30 on 9 Dec in IST
    expect(localDate(at, 'Asia/Kolkata')).toBe('2026-12-09');
    expect(localDate(at, 'UTC')).toBe('2026-12-08');
  });

  it('formats as YYYY-MM-DD', () => {
    expect(localDate(new Date('2026-01-05T12:00:00Z'), 'UTC')).toBe('2026-01-05');
  });
});
