import { outcomeOf, type Outcome } from './store';
import type { PastGame } from './past';
import type { Reason } from '../live/game';
import type { PuzzleLogRow, SideNote } from '../progress/db';

export interface Tally { n: number; won: number; drew: number; lost: number }
const empty = (): Tally => ({ n: 0, won: 0, drew: 0, lost: 0 });
const add = (t: Tally, o: Outcome) => { t.n++; t[o]++; };
/** Points per game as a percentage: a draw is half a point. */
export const scoreOf = (t: Tally): number => (t.n ? Math.round(((t.won + t.drew / 2) / t.n) * 100) : 0);

const EVEN = 50; // an opponent within this many points counts as even
export const PARTS = ['opening', 'middlegame', 'endgame'] as const;

export interface GameStats {
  all: Tally;
  avgMoves: number;
  avgOpponent: number | null;
  /** The highest rated opponent you have beaten. */
  bestWin: PastGame | null;
  /** The last ten results, oldest first. */
  form: Outcome[];
  /** Most wins in a row. */
  bestRun: number;
  versus: { stronger: Tally; even: Tally; weaker: Tally };
  /** How games end, most common first. Endings that are not known are left out. */
  ends: ({ reason: Reason } & Tally)[];
  openings: ({ name: string } & Tally)[];
  /** Averages over the games you have reviewed. */
  accuracy: ({ n: number } & Record<'all' | (typeof PARTS)[number], number | null>) | null;
}

const group = <K extends string>(rows: Map<K, Tally>, key: K, o: Outcome) => { const t = rows.get(key) ?? empty(); add(t, o); rows.set(key, t); };
const top = <K extends string>(rows: Map<K, Tally>, n: number): [K, Tally][] => [...rows].sort((a, b) => b[1].n - a[1].n).slice(0, n);
const mean = (xs: number[]): number | null => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null);

/** What a set of games says about you. Pure: `games` newest first, plus how to name a game's opening and ending. */
export function statsOf(games: PastGame[], opening: (g: PastGame) => string | null, ending: (g: PastGame) => Reason | null): GameStats {
  const all = empty();
  const versus = { stronger: empty(), even: empty(), weaker: empty() };
  const ends = new Map<Reason, Tally>();
  const openings = new Map<string, Tally>();
  let bestWin: PastGame | null = null;
  let run = 0;
  let bestRun = 0;
  for (const g of games) {
    const o = outcomeOf(g);
    add(all, o);
    run = o === 'won' ? run + 1 : 0;
    bestRun = Math.max(bestRun, run);
    if (g.botRating && g.from !== undefined) add(versus[g.botRating > g.from + EVEN ? 'stronger' : g.botRating < g.from - EVEN ? 'weaker' : 'even'], o);
    if (o === 'won' && g.botRating && g.botRating > (bestWin?.botRating ?? 0)) bestWin = g;
    const [name, why] = [opening(g), ending(g)];
    if (name) group(openings, name, o);
    if (why) group(ends, why, o);
  }
  const seen = games.flatMap((g) => (g.acc ? [g.acc] : []));
  const avg = (k: keyof SideNote) => mean(seen.flatMap((a) => (a[k] === null ? [] : [a[k]])));
  return {
    all, versus, bestWin, bestRun,
    avgMoves: mean(games.map((g) => Math.ceil(g.moves.length / 2))) ?? 0,
    avgOpponent: mean(games.flatMap((g) => (g.botRating ? [g.botRating] : []))),
    form: games.slice(0, 10).map(outcomeOf).reverse(),
    ends: top(ends, 5).map(([reason, t]) => ({ reason, ...t })),
    openings: top(openings, 6).map(([name, t]) => ({ name, ...t })),
    accuracy: seen.length ? { n: seen.length, all: avg('all'), opening: avg('opening'), middlegame: avg('middlegame'), endgame: avg('endgame') } : null,
  };
}

/** The same for puzzles, oldest first. `themes` are the ones worth naming. */
export function puzzleStats(log: Pick<PuzzleLogRow, 'correct' | 'themes'>[], themes: Set<string>) {
  const right = log.filter((r) => r.correct).length;
  let run = 0;
  let bestRun = 0;
  const by = new Map<string, Tally>();
  for (const r of log) {
    run = r.correct ? run + 1 : 0;
    bestRun = Math.max(bestRun, run);
    for (const th of r.themes ?? []) if (themes.has(th)) group(by, th, r.correct ? 'won' : 'lost');
  }
  return {
    n: log.length, right, bestRun,
    form: log.slice(-10).map((r): Outcome => (r.correct ? 'won' : 'lost')),
    themes: top(by, 6).map(([theme, t]) => ({ theme, ...t })),
  };
}
