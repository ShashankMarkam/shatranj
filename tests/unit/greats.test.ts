import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { GREATS, IDEAS, notesOf, plyOf } from '../../src/content/greats';
import { type GreatText } from '../../src/content/greatsText';
import en from '../../src/content/greats/en.json';
import hi from '../../src/content/greats/hi.json';
import { MASTERS } from '../../src/coach/steps';
import { winPercent } from '../../src/engine/score';

const EN = en as unknown as Record<string, GreatText>;
const HI = hi as unknown as Record<string, GreatText>;

describe('famous games', () => {
  it.each(GREATS.map((g) => [g.id, g] as const))('%s: legal, scored, told in both languages, and every label agrees with the engine', (id, g) => {
    const c = new Chess();
    const sans = g.moves.split(' ');
    for (const san of sans) c.move(san); // throws on an illegal move
    expect(g.cp).toHaveLength(sans.length + 1);
    expect(g.best.split(' ').length).toBeGreaterThanOrEqual(sans.length);

    const n = notesOf(id);
    expect(n.moments.length).toBeGreaterThanOrEqual(3);
    for (const m of n.moments) {
      const ply = plyOf(m.at);
      expect(ply, m.at).toBeLessThanOrEqual(sans.length);
      if (m.idea) expect(IDEAS).toContain(m.idea);
      const mine = (cp: number) => (m.at.endsWith('b') ? 100 - winPercent(cp) : winPercent(cp));
      const lost = mine(g.cp[ply - 1]) - mine(g.cp[ply]);
      if (m.grade === 'mistake' || m.grade === 'blunder' || m.grade === 'miss') expect(lost, m.at).toBeGreaterThanOrEqual(9);
      else if (m.grade === 'inaccuracy') expect(lost, m.at).toBeGreaterThanOrEqual(3);
      else if (m.grade !== 'book') expect(lost <= 10 || mine(g.cp[ply]) >= 75, m.at).toBe(true);
    }
    for (const text of [EN[id], HI[id]]) {
      for (const k of ['title', 'why', 'white', 'black'] as const) expect(text[k]).toBeTruthy();
      expect(Object.keys(text.m)).toEqual(n.moments.map((m) => m.at));
      expect(Object.keys(text.words ?? {})).toEqual((n.words ?? []).map((w) => w.at));
    }
    // a player's own account always says where it can be read
    for (const w of n.words ?? []) { expect(w.url).toMatch(/^https:\/\//); expect(n.moments.some((m) => m.at === w.at)).toBe(true); }
  });

  it('has every game the coach sets', () => {
    for (const id of Object.values(MASTERS).flat()) expect(GREATS.some((g) => g.id === id), id).toBe(true);
  });
});
