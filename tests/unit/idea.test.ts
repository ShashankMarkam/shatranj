import { describe, expect, it } from 'vitest';
import en from '../../src/i18n/en.json';
import hi from '../../src/i18n/hi.json';
import { ALL_THEME_IDS } from '../../src/puzzles/themes';
import { ideaOf } from '../../src/puzzles/idea';

describe('what made a puzzle work', () => {
  it('picks the most telling theme', () => {
    expect(ideaOf(['middlegame', 'short', 'sacrifice', 'fork'])).toBe('idea.fork');
    expect(ideaOf(['mate', 'mateIn4', 'long'])).toBe('idea.mateIn3');
    expect(ideaOf(['endgame', 'rookEndgame', 'crushing'])).toBeNull();
  });
  it('has a sentence in both languages for every theme it can pick', () => {
    for (const id of ALL_THEME_IDS) {
      const key = ideaOf([id]);
      if (key) { expect(en).toHaveProperty([key]); expect(hi).toHaveProperty([key]); }
    }
  });
});
