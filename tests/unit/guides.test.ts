import { describe, expect, it, beforeEach } from 'vitest';
import en from '../../src/i18n/en.json';
import hi from '../../src/i18n/hi.json';
import { IMBALANCES, STUDY_DAYS } from '../../src/content/guides';
import { shouldAutoLook } from '../../src/chess/look';

describe('guides', () => {
  it('has text in English and Hindi for every imbalance and study day', () => {
    const keys = [...IMBALANCES.flatMap((k) => [`imb.${k}.name`, `imb.${k}.text`]), ...STUDY_DAYS.flatMap((d) => [`plan.day.${d.day}`, `plan.${d.day}.t`, `plan.${d.day}.s`])];
    for (const k of keys) { expect(en, k).toHaveProperty([k]); expect(hi, k).toHaveProperty([k]); }
  });
});

describe('auto Look first', () => {
  beforeEach(() => localStorage.clear());
  it('opens once, only on a first lesson that starts with a move', () => {
    expect(shouldAutoLook('L1-U08-01', { type: 'makeMove' })).toBe(true);
    expect(shouldAutoLook('L1-U08-01', { type: 'makeMove' })).toBe(false);
    expect(shouldAutoLook('L1-U08-02', { type: 'makeMove' })).toBe(false);
    expect(shouldAutoLook('L1-U02-01', { type: 'tapSquare' })).toBe(false);
  });
});
