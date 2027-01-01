import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { Chess } from 'chess.js';
import en from '../../src/i18n/en.json';
import hi from '../../src/i18n/hi.json';
import { PUZZLE_BANDS, puzzleLevelOf } from '../../src/puzzles/levels';
import { ALL_THEME_IDS, THEME_CATEGORIES } from '../../src/puzzles/themes';
import { inLevel, pickSession, type PuzzleItem } from '../../src/puzzles/store';

const dir = 'public/puzzles';
const index = fs.existsSync(`${dir}/index.json`) ? JSON.parse(fs.readFileSync(`${dir}/index.json`, 'utf8')) : null;

const item = (id: string, rating: number): PuzzleItem => ({ id, fen: id, solution: ['a1a2'], rating, themes: [], popularity: 90, nbPlays: 500, gameUrl: '' });

describe('puzzle levels', () => {
  it('bands are disjoint and cover every rating', () => {
    expect(puzzleLevelOf(0)).toBe(1);
    expect(puzzleLevelOf(599)).toBe(1);
    expect(puzzleLevelOf(600)).toBe(2);
    expect(puzzleLevelOf(1199)).toBe(3);
    expect(puzzleLevelOf(2500)).toBe(10);
    expect(puzzleLevelOf(3300)).toBe(10);
    for (let i = 1; i < PUZZLE_BANDS.length; i++) expect(PUZZLE_BANDS[i][0]).toBe(PUZZLE_BANDS[i - 1][1] + 1);
  });
  it('inLevel keeps only that band', () => {
    const items = [item('a', 500), item('b', 650), item('c', 1000)];
    expect(inLevel(items, 2).map((p) => p.id)).toEqual(['b']);
  });
  it('never repeats a position under another id and never falls back to attempted puzzles', () => {
    const a=item('a',800);
    const b={...a,id:'b'};
    expect(pickSession([a,b],new Set())).toHaveLength(1);
    expect(pickSession([a,b],new Set(['a',a.fen+'|'+a.solution.join(' ')]))).toEqual([]);
  });
  it('pickSession puts unsolved first, easiest first, and caps the size', () => {
    const items = [item('a', 900), item('b', 700), item('c', 800), item('d', 650)];
    expect(pickSession(items, new Set(['b']), 3).map((p) => p.id)).toEqual(['d', 'c', 'a']);
    expect(pickSession(items, new Set(), 10)).toHaveLength(4);
  });
});

describe('puzzle theme names', () => {
  it.each(ALL_THEME_IDS)('ptheme.%s exists in English and Hindi', (id) => {
    expect((en as Record<string, unknown>)[`ptheme.${id}`]).toBeTypeOf('string');
    expect((hi as Record<string, unknown>)[`ptheme.${id}`]).toBeTypeOf('string');
  });
  it.each(THEME_CATEGORIES.map((c) => c.id))('pcat.%s exists', (id) => {
    expect((en as Record<string, unknown>)[`pcat.${id}`]).toBeTypeOf('string');
    expect((hi as Record<string, unknown>)[`pcat.${id}`]).toBeTypeOf('string');
  });
});

describe.skipIf(!index)('imported puzzle files', () => {
  it('index matches the app bands and every theme is categorised', () => {
    expect(index.levelBands).toEqual(PUZZLE_BANDS.map((b) => [...b]));
    for (const th of index.themes) expect(ALL_THEME_IDS, th.id).toContain(th.id);
  });
  it('every theme has 1000+ puzzles and every file is under 25 MiB', () => {
    for (const th of index.themes) {
      expect(th.count, th.id).toBeGreaterThanOrEqual(1000);
      expect(th.bytes, th.id).toBeLessThan(25 * 1024 * 1024);
    }
  });
  it('a sample of puzzles from each theme replays legally and ends on the player move', () => {
    for (const th of index.themes) {
      const items: PuzzleItem[] = JSON.parse(fs.readFileSync(`${dir}/${th.file}`, 'utf8'));
      expect(items.length).toBe(th.count);
      for (const p of items.filter((_, i) => i % 40 === 0)) {
        const c = new Chess(p.fen);
        expect(p.solution.length % 2, p.id).toBe(1);
        for (const m of p.solution) {
          expect(c.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] }), `${p.id} ${m}`).toBeTruthy();
        }
        expect(puzzleLevelOf(p.rating)).toBeGreaterThan(0);
      }
    }
  }, 60_000);
});
