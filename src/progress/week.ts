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

/** A month (YYYY-MM) as calendar cells, Monday first; the blanks before the 1st are null. */
export function monthCells(month: string): (string | null)[] {
  const [y, m] = month.split('-').map(Number);
  const blanks = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return [...Array<null>(blanks).fill(null), ...Array.from({ length: days }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`)];
}

/** A day counts when at least one lesson was finished or five practice puzzles were solved. */
export function dayCounts(row: { lessons: number; puzzles: number } | undefined): boolean {
  return !!row && (row.lessons >= 1 || row.puzzles >= 5);
}

export { daysBetween };
