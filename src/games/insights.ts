import { Chess } from 'chess.js';
import type { GameRow } from '../progress/db';
import { outcomeOf, type Outcome } from './store';

export interface Tally { n: number; won: number; drew: number; lost: number }
export interface Insights {
  total: number;
  all: Tally;
  white: Tally;
  black: Tally;
  /** Your first move as White, most played first. */
  openings: { san: string; n: number; points: number }[];
  avgMoves: number;
  /** The highest rated bot you have beaten. */
  bestWin: { botId: string; rating: number } | null;
  /** Newest first, up to 10. */
  recent: Outcome[];
}

const empty = (): Tally => ({ n: 0, won: 0, drew: 0, lost: 0 });
const add = (t: Tally, o: Outcome) => { t.n++; t[o]++; };

/** What your bot games say about you. Pure: pass the games in, get the numbers out. */
/** Results by opening, most played first. `name` turns a game's moves into an opening name. */
export function byOpening(games: GameRow[], name: (moves: string[]) => string | null): { name: string; n: number; points: number }[] {
  const rows = new Map<string, { n: number; points: number }>();
  for (const g of games) {
    const key = name(g.moves);
    if (!key) continue;
    const o = outcomeOf(g);
    const row = rows.get(key) ?? { n: 0, points: 0 };
    row.n++;
    row.points += o === 'won' ? 1 : o === 'drew' ? 0.5 : 0;
    rows.set(key, row);
  }
  return [...rows].map(([k, v]) => ({ name: k, ...v })).sort((a, b) => b.n - a.n).slice(0, 6);
}

export function insightsOf(games: GameRow[]): Insights {
  const all = empty(), white = empty(), black = empty();
  const first = new Map<string, { n: number; points: number }>();
  let plies = 0;
  let bestWin: Insights['bestWin'] = null;
  const newest = [...games].sort((a, b) => b.at.localeCompare(a.at));
  for (const g of games) {
    const o = outcomeOf(g);
    add(all, o);
    add(g.you === 'w' ? white : black, o);
    plies += g.moves.length;
    if (o === 'won' && (!bestWin || g.botRating > bestWin.rating)) bestWin = { botId: g.botId, rating: g.botRating };
    if (g.you === 'w' && g.moves[0]) {
      const c = new Chess();
      const m = c.move({ from: g.moves[0].slice(0, 2), to: g.moves[0].slice(2, 4), promotion: g.moves[0][4] });
      const row = first.get(m.san) ?? { n: 0, points: 0 };
      row.n++;
      row.points += o === 'won' ? 1 : o === 'drew' ? 0.5 : 0;
      first.set(m.san, row);
    }
  }
  return {
    total: games.length, all, white, black,
    openings: [...first].map(([san, v]) => ({ san, ...v })).sort((a, b) => b.n - a.n).slice(0, 5),
    avgMoves: games.length ? Math.round(plies / games.length / 2) : 0,
    bestWin,
    recent: newest.slice(0, 10).map(outcomeOf),
  };
}
