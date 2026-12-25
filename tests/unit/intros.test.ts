import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import en from '../../src/i18n/en.json';
import hi from '../../src/i18n/hi.json';
import { INTROS, introUnitFor } from '../../src/content/intros';
import { ALL_UNITS } from '../../src/content/levels';

const SQUARE = /^[a-h][1-8]$/;

describe('unit intros', () => {
  it('covers every unit, each with a recap', () => {
    for (const unit of ALL_UNITS) {
      expect(INTROS, unit.id).toHaveProperty([unit.id]);
      expect(en, unit.id).toHaveProperty([`recap.${unit.id}`]);
    }
  });

  it('has a short text in English and Hindi, and valid squares', () => {
    for (const [unit, intro] of Object.entries(INTROS)) {
      const key = `intro.${unit}`;
      expect(en, key).toHaveProperty([key]);
      expect(hi, key).toHaveProperty([key]);
      expect((en as unknown as Record<string, string>)[key].length, `${key} stays short`).toBeLessThanOrEqual(85);
      const go = intro.arrows?.find((a) => a.tone === 'right' && !/^L[1-3]-/.test(unit));
      if (go) expect(() => new Chess(intro.fen).move(go), `${unit} arrow is a legal move`).not.toThrow();
      for (const a of intro.arrows ?? []) expect([a.from, a.to].every((q) => SQUARE.test(q)), unit).toBe(true);
    }
  });

  it('shows an intro only before the first lesson of a unit', () => {
    expect(introUnitFor('L1-U05-01')).toBe('L1-U05');
    expect(introUnitFor('L1-U05-02')).toBeNull();
    expect(introUnitFor('L2-U01-01')).toBe('L2-U01');
    expect(introUnitFor('L4-U01-01')).toBe('L4-U01');
    expect(introUnitFor('L9-U09-01')).toBeNull();
  });
});
