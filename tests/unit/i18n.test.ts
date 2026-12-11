import { describe, expect, it } from 'vitest';
import en from '../../src/i18n/en.json';
import hi from '../../src/i18n/hi.json';

const keys = (o: Record<string, unknown>) => Object.keys(o).filter((k) => k !== '_review').sort();

describe('i18n files', () => {
  it('en and hi have exactly the same keys', () => {
    expect(keys(hi)).toEqual(keys(en));
  });

  it('every value is a non-empty string', () => {
    for (const file of [en, hi] as Record<string, unknown>[]) {
      for (const k of keys(file)) {
        expect(typeof file[k], k).toBe('string');
        expect((file[k] as string).trim().length, k).toBeGreaterThan(0);
      }
    }
  });

  it('the app name is translated', () => {
    expect(en['app.name']).toBe('Shatranj');
    expect(hi['app.name']).toBe('शतरंज');
  });
});
