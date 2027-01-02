import { describe, expect, it } from 'vitest';
import { diagnose, areasOf, areaOfSkills } from '../../src/coach/diagnose';
import { MASTERS, USE, doneSteps, putToUse, makePlan, minutesOf, type Facts } from '../../src/coach/steps';
import { ALL_THEME_IDS } from '../../src/puzzles/themes';
import { DRILLS } from '../../src/endgames/drills';
import { ALL_UNITS } from '../../src/content/levels';
import { GREATS, notesOf, plyOf } from '../../src/content/greats';
import type { Scan } from '../../src/progress/db';

const scan = (i: number, slips: Scan['slips'], more: Partial<Scan> = {}): Scan => ({ at: `2026-12-${String(i + 1).padStart(2, '0')}`, you: 'w', result: 'lost', slips, ...more });
const hang = { ply: 20, key: 'hang', phase: 'middlegame' as const };
const facts = (f: Partial<Facts> = {}): Facts => ({ date: '2026-12-24', level: 3, lesson: 'L3-U01-01', due: 0, fix: 0, wins: 0, focus: null, minutes: 34, openings: [], guessed: new Set(), drills: new Set(), base: { lessons: 0, puzzles: 0, reviews: 0, games: 0 }, ...f });

describe('the coach', () => {
  it('says nothing about a player from one or two games', () => {
    expect(diagnose([]).found).toEqual([]);
    expect(diagnose([scan(1, [hang]), scan(2, [hang])]).found).toEqual([]);
  });
  it('names the habit that shows up in the most games, and counts them', () => {
    const d = diagnose([scan(1, [hang]), scan(2, [hang, hang]), scan(3, [{ ply: 60, key: 'generic', phase: 'endgame' }]), scan(4, [hang])]);
    expect(d.found[0]).toEqual({ area: 'loose', games: 3, of: 4 });
    expect(d.found.some((f) => f.area === 'endgame')).toBe(false); // once is not a habit
  });
  it('sees missed chances, thrown wins and rushing apart from given pieces', () => {
    expect([...areasOf({ slips: [{ ply: 1, key: 'fork', phase: 'opening', rushed: true }], lostWin: true })].sort()).toEqual(['convert', 'missed', 'rush']);
    expect([...areasOf({ slips: [{ ply: 1, key: 'gains', phase: 'opening' }] })]).toEqual(['opening']);
  });
  it('falls back to the weakest puzzle skill', () => {
    expect(areaOfSkills([{ id: 'endgames', to: '', n: 9, pct: 40 }, { id: 'forks', to: '', n: 9, pct: 60 }])).toEqual({ area: 'endgame', pct: 40 });
    expect(areaOfSkills([{ id: 'forks', to: '', n: 9, pct: 90 }])).toBeNull();
  });
});

describe('a unit put to use', () => {
  it('opens a move whose story is told, played well by the hero, or a real drill', () => {
    for (const [unit, [id, at]] of Object.entries(USE)) {
      expect(ALL_UNITS.map((u) => u.id), unit).toContain(unit);
      if (!at) { expect(DRILLS.map((d) => d.id), unit).toContain(id); continue; }
      expect(notesOf(id).moments.find((m) => m.at === at)?.grade, `${unit} ${id} ${at}`).toMatch(/great|brilliant|best/);
      expect(putToUse(unit)!.to).toBe(`/analyze/classics?g=${id}&at=${plyOf(at)}`);
    }
  });
});

describe('a session', () => {
  it('gives a beginner one lesson and the mini-game of the piece, and nothing harder', () => {
    expect(makePlan(facts({ level: 1, lesson: 'L1-U02-01' })).steps.map((s) => s.kind)).toEqual(['lesson', 'drill']);
    expect(makePlan(facts({ level: 1, lesson: 'L1-U01-01' })).steps.map((s) => s.kind)).toEqual(['lesson']);
  });
  it('takes puzzles from an opening you train when openings are the weak spot', () => {
    const own = makePlan(facts({ focus: 'opening', openings: [{ id: 'italian-game', name: 'Italian Game' }], minutes: 90 })).steps.find((s) => s.kind === 'solve');
    expect(own).toEqual({ kind: 'solve', to: '/train/openings/italian-game/tactics', need: 5, what: 'italian-game', name: 'Italian Game' });
  });
  it('starts with what is due and ends with playing', () => {
    const p = makePlan(facts({ due: 20, minutes: 60 }));
    expect(p.steps[0]).toMatchObject({ kind: 'review', need: 8 });
    expect(['play', 'drill']).toContain(p.steps.at(-1)!.kind);
  });
  it('puts your own mistakes early in the day, a few at a time, ticked when the round is done', () => {
    const p = makePlan(facts({ due: 4, fix: 9, focus: 'loose' }));
    expect(p.steps[1]).toEqual({ kind: 'fix', to: '/analyze/mistakes/drill?area=loose', need: 3, what: 'loose' });
    expect(doneSteps({ ...p, ticked: ['fix'] }, p.base)[1]).toBe(true);
  });
  it('gives a player who lets wins go one of their own to win back', () => {
    expect(makePlan(facts({ focus: 'convert', wins: 2, minutes: 90 })).steps.at(-1)).toEqual({ kind: 'drill', to: '/analyze/win', what: 'win' });
    expect(makePlan(facts({ focus: 'loose', wins: 2, minutes: 90 })).steps.some((s) => s.what === 'win')).toBe(false);
  });
  it('asks for the endings that suit the level, the easiest not done yet first', () => {
    const drill = (level: number, done: string[] = []) => makePlan(facts({ level, lesson: null, focus: 'endgame', minutes: 90, drills: new Set(done) })).steps.find((s) => s.kind === 'drill')?.what;
    expect(drill(2)).toBe('mateQ');
    expect(drill(2, DRILLS.filter((d) => d.level <= 2).map((d) => d.id))).toBeUndefined();
    expect(drill(4, DRILLS.filter((d) => d.level <= 3).map((d) => d.id))).toBe('corner');
  });
  it('fits the time a player has, for every level, area and day', () => {
    for (const minutes of [17, 34, 51, 69]) for (const level of [2, 4, 8]) for (const focus of Object.keys(MASTERS) as (keyof typeof MASTERS)[]) for (const date of ['2026-12-24', '2026-12-25']) {
      const p = makePlan(facts({ minutes, level, focus, date, due: 9, fix: 9, lesson: level > 3 ? null : 'L2-U01-01' }));
      expect(p.steps.length).toBeGreaterThanOrEqual(2);
      expect(minutesOf(p.steps) <= minutes || p.steps.length <= 3).toBe(true);
    }
  });
  it('ticks a step only for what was done after the plan was made', () => {
    const p = makePlan(facts({ due: 5, base: { lessons: 1, puzzles: 10, reviews: 0, games: 2 } }));
    expect(doneSteps(p, p.base).some(Boolean)).toBe(false);
    const done = doneSteps({ ...p, ticked: ['master'] }, { lessons: 2, puzzles: 15, reviews: 5, games: 3 });
    expect(done.every(Boolean)).toBe(true);
  });
  it('only sends players to things that exist', () => {
    for (const list of Object.values(MASTERS)) for (const id of list) expect(GREATS.map((g) => g.id)).toContain(id);
    for (let d = 1; d < 29; d++) for (const focus of Object.keys(MASTERS) as (keyof typeof MASTERS)[]) {
      for (const s of makePlan(facts({ date: `2027-01-${String(d).padStart(2, '0')}`, focus })).steps) {
        if (s.kind === 'solve') expect(ALL_THEME_IDS).toContain(s.what);
        if (s.kind === 'drill') expect(DRILLS.map((x) => x.id)).toContain(s.what);
      }
    }
  });
});
