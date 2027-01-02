import { pastGames } from '../games/past';
import { db, type DailyRow, type GameRow, type PuzzleLogRow } from './db';
import { dayCounts } from './week';
import { dayBefore } from './streak';
import { today } from './clock';
import { localDate } from './dates';
import { outcomeOf } from '../games/store';

export interface WeekSummary {
  /** Days with real practice, out of 7. */
  days: number;
  lessons: number;
  puzzles: number;
  /** Share of puzzles solved first try this week and the week before (null when there were fewer than 5). */
  accNow: number | null;
  accBefore: number | null;
  games: number;
  wins: number;
}

/** The seven dates ending on `end`, oldest first. */
export function lastSeven(end: string): string[] {
  const out = [end];
  while (out.length < 7) out.unshift(dayBefore(out[0]));
  return out;
}

/** Accuracy counts first tries on your own: not review replays, hints or shown answers. */
const share = (all: PuzzleLogRow[]): number | null => {
  const rows = all.filter((r) => !r.review && r.outcome !== 'assisted' && r.outcome !== 'revealed');
  return rows.length >= 5 ? Math.round((rows.filter((r) => r.correct).length / rows.length) * 100) : null;
};

/** The last seven days as numbers. Dates are local YYYY-MM-DD; puzzle and game times are ISO and compared by day. */
export function summariseWeek(dates: string[], daily: DailyRow[], log: PuzzleLogRow[], games: Pick<GameRow, 'at' | 'you' | 'result'>[]): WeekSummary {
  const first = dates[0];
  const prevFirst = dates.reduce((d) => dayBefore(d), first); // seven days before `first`: where the week before starts
  const byDate = new Map(daily.map((d) => [d.date, d]));
  const rows = dates.map((d) => byDate.get(d));
  // times are stored in UTC; the week is the player's own calendar
  const dayOf = (at: string) => localDate(new Date(at));
  const inWeek = (at: string) => dayOf(at) >= first && dayOf(at) <= dates[dates.length - 1];
  const inBefore = (at: string) => dayOf(at) >= prevFirst && dayOf(at) < first;
  const weekGames = games.filter((g) => inWeek(g.at));
  return {
    days: rows.filter(dayCounts).length,
    lessons: rows.reduce((n, r) => n + (r?.lessons ?? 0), 0),
    puzzles: rows.reduce((n, r) => n + (r?.puzzles ?? 0), 0),
    accNow: share(log.filter((r) => inWeek(r.at))),
    accBefore: share(log.filter((r) => inBefore(r.at))),
    games: weekGames.length,
    wins: weekGames.filter((g) => outcomeOf(g) === 'won').length,
  };
}

/** One habit to work on, chosen from the numbers. */
export type Habit = 'check' | 'slow' | 'steady' | 'start';
export function habitOf(s: WeekSummary): Habit {
  if (s.days === 0) return 'start';
  if (s.accNow !== null && s.accNow < 60) return 'slow';
  if (s.games > 0 && s.wins * 2 < s.games) return 'check';
  return 'steady';
}

export async function loadWeek(): Promise<WeekSummary> {
  const dates = lastSeven(today());
  const [daily, log, games] = await Promise.all([db.daily.bulkGet(dates), db.puzzleLog.toArray(), pastGames()]);
  return summariseWeek(dates, daily.filter((d): d is DailyRow => !!d), log, games);
}
