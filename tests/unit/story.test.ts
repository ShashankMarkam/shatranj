import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Chess, type PieceSymbol, type Square } from 'chess.js';
import { storyOf } from '../../src/chess/story';
import { playUci } from '../../src/chess/moves';
import en from '../../src/i18n/en.json';

const TEXT = en as Record<string, string>;
const keys = (fen: string, line: string) => storyOf(fen, line.split(' ')).map((b) => b.key);

describe('storyOf', () => {
  it('names the two pieces a knight forks', () => {
    const [b] = storyOf('r3k3/8/8/3N4/8/8/8/4K3 w - - 0 1', ['d5c7']);
    expect(b.key).toBe('fork');
    expect([b.params.as, b.params.bs].sort()).toEqual(['a8', 'e8']);
  });
  it('says mate when it is mate, and a free piece when nothing guards it', () => {
    expect(keys('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', 'a1a8')).toEqual(['mateNow']);
    expect(keys('4k3/8/8/3r4/8/8/3R4/4K3 w - - 0 1', 'd2d5')).toEqual(['free']);
  });

  it('is true on real puzzles, has words for every beat, and explains nearly all of them', () => {
    const all = readdirSync('public/puzzles').filter((f) => /\.json$/.test(f) && f !== 'index.json').flatMap((f) => {
      const d = JSON.parse(readFileSync(`public/puzzles/${f}`, 'utf8')) as unknown;
      const found: { fen: string; solution: string[] }[] = [];
      const walk = (x: unknown): void => { if (Array.isArray(x)) x.forEach(walk); else if (x && typeof x === 'object') { const p = x as { fen?: string; solution?: string[] }; if (p.fen && Array.isArray(p.solution)) found.push(p as never); else Object.values(x).forEach(walk); } };
      walk(d);
      return found.filter((_, i) => i % Math.max(1, Math.floor(found.length / 10)) === 0);
    });
    expect(all.length).toBeGreaterThan(100);
    let told = 0;
    for (const p of all) {
      const beats = storyOf(p.fen, p.solution);
      if (beats.length) told++;
      expect(beats.length).toBeLessThanOrEqual(2);
      for (const b of beats) {
        const words = TEXT[`story.${b.key}`];
        expect(words, b.key).toBeTruthy();
        for (const [, name] of words.matchAll(/\{\{(\w+)\}\}/g)) expect(b.params[name], `${b.key}.${name}`).toBeTruthy();
        // the square named really holds the piece named, once the move is on the board
        const c = new Chess(p.fen);
        for (const u of p.solution) { if (playUci(c, u)?.san === b.params.san) break; }
        if (b.params.as) expect(c.get(b.params.as as Square)?.type).toBe(b.params.a as PieceSymbol);
        if (b.key === 'mate' || b.key === 'mateNow') expect(c.isCheckmate()).toBe(true);
      }
    }
    expect(told / all.length).toBeGreaterThan(0.9);
  });
});
