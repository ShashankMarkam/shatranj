import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { nameAt, parseOpenings, type RawOpenings } from '../../src/openings/data';
import { DEFAULT_FILTERS, filterFamilies, filterLines, matchesQuery, sortFamilies, sortLines } from '../../src/openings/filter';
import { bookMoves, buildTree, nodeAt } from '../../src/openings/tree';
import { INTERVALS, addDays, countCards, grade, newCard, pickSession, type Card } from '../../src/openings/srs';

const raw = JSON.parse(readFileSync('public/openings/openings.json', 'utf8')) as RawOpenings;
const data = parseOpenings(raw);
const none = new Set<string>();

describe('opening data', () => {
  it('has the whole library, every line unique', () => {
    expect(data.families.length).toBeGreaterThan(140);
    expect(data.lineById.size).toBeGreaterThan(3800);
    expect(new Set(raw.lines.map((l) => l[0])).size).toBe(raw.lines.length);
  });

  it('every line is legal and its thumbnail board matches its moves', () => {
    for (const line of data.lineById.values()) {
      const c = new Chess();
      for (const m of line.uci) {
        const mv = c.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] });
        expect(mv, `${line.name}: ${m}`).toBeTruthy();
      }
      expect(c.fen().split(' ')[0]).toBe(line.board);
    }
  }, 60000);

  it('families have a base line, a first move and a side', () => {
    const sicilian = data.famById.get('sicilian-defense')!;
    expect(sicilian.side).toBe('b');
    expect(sicilian.first).toBe('e4');
    expect(sicilian.base.uci).toEqual(['e2e4', 'c7c5']);
    expect(data.famById.get('italian-game')!.side).toBe('w');
    expect(data.famById.get('queens-gambit-declined')!.first).toBe('d4');
    expect(data.famById.get('italian-game')!.featured).toBe(1);
  });

  it('names a position by the longest known line it follows', () => {
    expect(nameAt(data, ['e2e4', 'c7c5'])).toBe('Sicilian Defense');
    expect(nameAt(data, ['e2e4', 'c7c5', 'g1f3', 'd7d6', 'd2d4', 'c5d4', 'f3d4', 'g8f6', 'b1c3', 'a7a6'])).toContain('Najdorf');
    expect(nameAt(data, [])).toBeNull();
  });
});

describe('filter and sort', () => {
  const all = data.families;
  it('searches names without accents or apostrophes, and by ECO', () => {
    expect(matchesQuery("Grünfeld Defense", 'D80', 'grunfeld')).toBe(true);
    expect(matchesQuery("Queen's Gambit", 'D06', 'queens gambit')).toBe(true);
    expect(matchesQuery('Sicilian Defense', 'B20', 'b20')).toBe(true);
    expect(matchesQuery('Sicilian Defense', 'B20', 'french')).toBe(false);
    const r = filterFamilies(all, { ...DEFAULT_FILTERS, query: 'najdorf' }, none);
    expect(r.map((f) => f.id)).toContain('sicilian-defense');
  });

  it('filters by side, first move, ECO group, featured and my repertoire', () => {
    const black = filterFamilies(all, { ...DEFAULT_FILTERS, side: 'b' }, none);
    expect(black.length).toBeGreaterThan(30);
    expect(black.every((f) => f.side === 'b')).toBe(true);
    const e4 = filterFamilies(all, { ...DEFAULT_FILTERS, first: 'e4' }, none);
    expect(e4.every((f) => f.first === 'e4')).toBe(true);
    const c = filterFamilies(all, { ...DEFAULT_FILTERS, eco: 'C' }, none);
    expect(c.some((f) => f.id === 'ruy-lopez')).toBe(true);
    expect(c.some((f) => f.id === 'sicilian-defense')).toBe(false);
    const feat = filterFamilies(all, { ...DEFAULT_FILTERS, featured: true }, none);
    expect(feat.length).toBe(36);
    const mine = filterFamilies(all, { ...DEFAULT_FILTERS, mine: true }, new Set(['ruy-lopez']));
    expect(mine.map((f) => f.id)).toEqual(['ruy-lopez']);
  });

  it('sorts', () => {
    expect(sortFamilies(all, 'featured')[0].id).toBe('italian-game');
    const names = sortFamilies(all, 'name').map((f) => f.name);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
    const eco = sortFamilies(all, 'eco').map((f) => f.eco);
    expect(eco).toEqual([...eco].sort());
    expect(sortFamilies(all, 'variations')[0].id).toBe('sicilian-defense');
    const s = sortFamilies(all, 'shortest');
    expect(s[0].base.plies).toBeLessThanOrEqual(s[s.length - 1].base.plies);
  });

  it('lists and filters every variation', () => {
    const lines = filterLines(all, DEFAULT_FILTERS, none, none);
    expect(lines.length).toBe(data.lineById.size);
    const q = filterLines(all, { ...DEFAULT_FILTERS, query: 'najdorf english attack' }, none, none);
    expect(q.length).toBeGreaterThan(0);
    expect(q.every((e) => /najdorf/i.test(e.line.name))).toBe(true);
    const sorted = sortLines(q, 'longest');
    expect(sorted[0].line.plies).toBeGreaterThanOrEqual(sorted[sorted.length - 1].line.plies);
    const mine = filterLines(all, { ...DEFAULT_FILTERS, mine: true }, none, new Set([q[0].line.id]));
    expect(mine.map((e) => e.line.id)).toEqual([q[0].line.id]);
  });
});

describe('opening tree', () => {
  const fam = data.famById.get('italian-game')!;
  const tree = buildTree(fam.lines);
  it('lists book moves, most common first, and nothing off book', () => {
    const after = bookMoves(tree, ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4']);
    expect(after).toContain('f8c5');
    expect(after.length).toBeGreaterThan(1);
    const counts = after.map((m) => nodeAt(tree, ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', m])!.lines);
    expect(counts).toEqual([...counts].sort((a, b) => b - a));
    expect(bookMoves(tree, ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'h7h5'])).toEqual([]);
  });
});

describe('spaced repetition', () => {
  const day = '2026-12-11';
  const card = (over: Partial<Card> = {}): Card => ({ ...newCard('l1', 'f1', 'w', day), ...over });

  it('adds days across month ends', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-02-27', 3)).toBe('2026-03-02');
  });

  it('a perfect run climbs a box and waits longer each time', () => {
    let c = card();
    const due: string[] = [];
    for (let i = 0; i < 4; i++) { c = grade(c, 0, day); due.push(c.due); }
    expect(c.box).toBe(4);
    expect(due).toEqual([addDays(day, 1), addDays(day, 3), addDays(day, 7), addDays(day, 14)]);
    expect(c.reps).toBe(4);
    expect(c.introduced).toBe(day);
  });

  it('never goes past the top box', () => {
    let c = card({ box: 7 });
    c = grade(c, 0, day);
    expect(c.box).toBe(7);
    expect(c.due).toBe(addDays(day, INTERVALS[7]));
  });

  it('one or two slips keep the box and bring the line back tomorrow', () => {
    const c = grade(card({ box: 3, reps: 3 }), 2, day);
    expect(c.box).toBe(3);
    expect(c.due).toBe(addDays(day, 1));
    expect(c.lapses).toBe(1);
  });

  it('three slips send it back to the start, due today', () => {
    const c = grade(card({ box: 5, reps: 5 }), 3, day);
    expect(c.box).toBe(0);
    expect(c.due).toBe(day);
    expect(c.lapses).toBe(1);
  });

  it('counts new, due and learned lines', () => {
    const cards = [card({ id: 'a' }), card({ id: 'b', reps: 2, due: '2026-12-10' }), card({ id: 'c', reps: 2, due: '2026-12-20' })];
    expect(countCards(cards, day)).toEqual({ due: 1, fresh: 1, learned: 2, total: 3 });
  });

  it('a session puts due lines first, then at most five new ones a day', () => {
    const fresh = Array.from({ length: 8 }, (_, i) => card({ id: `n${i}`, added: day }));
    const due = [card({ id: 'old', reps: 1, due: '2026-12-01', box: 2 }), card({ id: 'recent', reps: 1, due: '2026-12-10', box: 1 })];
    const s = pickSession([...fresh, ...due], day);
    expect(s.map((c) => c.id)).toEqual(['old', 'recent', 'n0', 'n1', 'n2', 'n3', 'n4']);
    const learnedToday = card({ id: 'done', reps: 1, due: '2026-12-12', introduced: day });
    const s2 = pickSession([learnedToday, ...fresh], day, { newPerDay: 5 });
    expect(s2.length).toBe(4);
  });

  it('a session can be limited to one opening', () => {
    const cards = [card({ id: 'a', famId: 'x' }), card({ id: 'b', famId: 'y' })];
    expect(pickSession(cards, day, { famId: 'y' }).map((c) => c.id)).toEqual(['b']);
  });
});
