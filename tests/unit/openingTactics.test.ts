import { readFileSync, readdirSync } from 'node:fs';
import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import tactics from '../../src/openings/tactics.json';
import openings from '../../public/openings/openings.json';
import { nearest, type PuzzleItem } from '../../src/puzzles/store';

describe('tactics from an opening', () => {
  const families = new Set(openings.families.map((f) => f[0]));
  it('has a file for every opening it promises, with legal lines that end on your move', () => {
    const files = readdirSync('public/puzzles').filter((f) => f.startsWith('opening-'));
    expect(files.length).toBe(Object.keys(tactics).length);
    for (const [fam, count] of Object.entries(tactics)) {
      expect(families.has(fam), fam).toBe(true);
      const set = JSON.parse(readFileSync(`public/puzzles/opening-${fam}.json`, 'utf8')) as PuzzleItem[];
      expect(set.length, fam).toBe(count);
      expect(count, fam).toBeGreaterThanOrEqual(10);
      for (const p of set.filter((_, i) => i % 7 === 0)) {
        const c = new Chess(p.fen);
        for (const m of p.solution) expect(c.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] }), `${p.id} ${m}`).toBeTruthy();
        expect(p.solution.length % 2).toBe(1);
      }
    }
  });
  it('picks the unsolved ones closest to your rating, easiest first', () => {
    const items = [800, 1000, 1190, 1210, 1400, 2000].map((rating) => ({ id: String(rating), rating, fen: String(rating), solution: [], themes: [], popularity: 0, nbPlays: 0, gameUrl: "" }) as PuzzleItem);
    expect(nearest(items, new Set(['1210']), 1200, 3).map((p) => p.rating)).toEqual([1000, 1190, 1400]);
    expect(nearest(items, new Set(), 1200, 2).map((p) => p.rating)).toEqual([1190, 1210]);
  });
});
