import { daysBetween } from './streak';

const MS_DAY = 86_400_000;

/** The seven dates Monday..Sunday of the week that contains `today` (local YYYY-MM-DD). */
export function weekDates(today: string): { dates: string[]; todayIndex: number } {
  const [y, m, d] = today.split('-').map(Number);
  const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0 = Sunday
  const todayIndex = (weekday + 6) % 7;
  const monday = Date.UTC(y, m - 1, d) - todayIndex * MS_DAY;
  return { dates: Array.from({ length: 7 }, (_, i) => new Date(monday + i * MS_DAY).toISOString().slice(0, 10)), todayIndex };
}

/** A day counts when at least one lesson was finished or five practice puzzles were solved. */
export function dayCounts(row: { lessons: number; puzzles: number } | undefined): boolean {
  return !!row && (row.lessons >= 1 || row.puzzles >= 5);
}

export { daysBetween };
