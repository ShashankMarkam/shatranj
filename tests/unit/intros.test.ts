import { describe, expect, it } from 'vitest';
import en from '../../src/i18n/en.json';
import hi from '../../src/i18n/hi.json';
import { INTROS, introUnitFor } from '../../src/content/intros';
import { ALL_UNITS } from '../../src/content/levels';

const SQUARE = /^[a-h][1-8]$/;

describe('unit intros', () => {
  it('covers every unit of Levels 1 to 3, each with a recap', () => {
    for (const unit of ALL_UNITS.filter((u) => u.level <= 3)) {
      expect(INTROS, unit.id).toHaveProperty([unit.id]);
      expect(en, unit.id).toHaveProperty([`recap.${unit.id}`]);
    }
  });

  it('has every line in English and Hindi, and valid squares', () => {
    for (const [unit, intro] of Object.entries(INTROS)) {
      for (let i = 1; i <= intro.lines; i++) {
        const key = `intro.${unit}.${i}`;
        expect(en, key).toHaveProperty([key]);
        expect(hi, key).toHaveProperty([key]);
      }
      for (const a of intro.arrows ?? []) expect([a.from, a.to].every((q) => SQUARE.test(q)), unit).toBe(true);
    }
  });

  it('shows an intro only before the first lesson of a unit', () => {
    expect(introUnitFor('L1-U05-01')).toBe('L1-U05');
    expect(introUnitFor('L1-U05-02')).toBeNull();
    expect(introUnitFor('L2-U01-01')).toBe('L2-U01');
    expect(introUnitFor('L4-U01-01')).toBeNull();
  });
});
