import type { DailyRow, PuzzleLogRow } from '../progress/db';
import type { PastGame } from './past';
import { outcomeOf } from './store';

/** One year on this device, in numbers. */
export function recapOf(year: string, games: Omit<PastGame, 'id'>[], log: PuzzleLogRow[], daily: DailyRow[]) {
  const mine = games.filter((g) => g.at.startsWith(year));
  const days = daily.filter((d) => d.date.startsWith(year) && d.xp > 0);
  const beaten = mine.filter((g) => outcomeOf(g) === 'won' && g.botRating > 0).sort((a, b) => b.botRating - a.botRating)[0];
  return {
    days: days.length,
    xp: days.reduce((n, d) => n + d.xp, 0),
    lessons: days.reduce((n, d) => n + d.lessons, 0),
    puzzles: log.filter((r) => r.correct && r.at.startsWith(year)).length,
    games: mine.length,
    wins: mine.filter((g) => outcomeOf(g) === 'won').length,
    longest: mine.reduce((n, g) => Math.max(n, Math.ceil(g.moves.length / 2)), 0),
    beaten: beaten ?? null,
  };
}
