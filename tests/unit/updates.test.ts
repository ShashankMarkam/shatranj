import { describe, expect, it } from 'vitest';
import en from '../../src/i18n/updates.en.json';
import hi from '../../src/i18n/updates.hi.json';
import { CURRENT_VERSION, UPDATES, updateKey } from '../../src/content/updates';

describe('update log', () => {
  it('has a title and every item in English and Hindi, newest first, with real dates', () => {
    for (const u of UPDATES) {
      const keys = [`${updateKey(u.version)}.title`, ...Array.from({ length: u.items }, (_, i) => `${updateKey(u.version)}.${i + 1}`)];
      for (const k of keys) { expect(en, k).toHaveProperty([k]); expect(hi, k).toHaveProperty([k]); }
      expect(Number.isNaN(new Date(u.date).getTime()), u.version).toBe(false);
    }
    const dates = UPDATES.map((u) => u.date);
    expect([...dates].sort().reverse()).toEqual(dates);
    expect(CURRENT_VERSION).toBe(UPDATES[0].version);
  });
});
