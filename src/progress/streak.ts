/** Streak rules (brief section 17). Pure: dates are local YYYY-MM-DD strings. */
export interface StreakState {
  current: number;
  best: number;
  lastActiveDate: string | null;
  freezes: number;
  freezeUsedDates: string[];
}

export const MAX_FREEZES = 2;
export const EMPTY_STREAK: StreakState = { current: 0, best: 0, lastActiveDate: null, freezes: 0, freezeUsedDates: [] };

const MS_DAY = 86_400_000;
function utc(date: string): number {
  const [y, m, d] = date.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

export function dayBefore(date: string): string {
  return new Date(utc(date) - MS_DAY).toISOString().slice(0, 10);
}

/** Whole calendar days from `a` to `b` (negative if b is earlier). */
export function daysBetween(a: string, b: string): number {
  return Math.round((utc(b) - utc(a)) / MS_DAY);
}

/** Streak after the first counting activity on `today`. */
export function nextStreak(prev: Partial<StreakState> | undefined, today: string): StreakState {
  const p: StreakState = { ...EMPTY_STREAK, ...prev };
  const last = p.lastActiveDate;
  // Same day, or the device date went backwards (time zone change): nothing to add, never crash.
  if (last !== null && daysBetween(last, today) <= 0) return { ...p, current: Math.max(p.current, 1), best: Math.max(p.best, p.current, 1) };

  let current = 1;
  let freezes = p.freezes;
  let used = p.freezeUsedDates;
  if (last !== null) {
    const gap = daysBetween(last, today);
    if (gap === 1) current = p.current + 1;
    else if (gap === 2 && freezes > 0) {
      freezes -= 1;
      used = [...used, dayBefore(today)];
      current = p.current + 1;
    }
  }
  // A freeze is earned each time the streak climbs onto a multiple of 7, up to the cap.
  if (current > 1 && current % 7 === 0) freezes = Math.min(MAX_FREEZES, freezes + 1);
  return { current, best: Math.max(p.best, current), lastActiveDate: today, freezes, freezeUsedDates: used };
}

/** What to show: 0 once the streak has lapsed (a missed day with no freeze, or more than one missed day). */
export function displayStreak(state: Partial<StreakState> | undefined, today: string): number {
  const s = { ...EMPTY_STREAK, ...state };
  if (s.lastActiveDate === null) return 0;
  const gap = daysBetween(s.lastActiveDate, today);
  if (gap <= 1) return s.current;
  if (gap === 2 && s.freezes > 0) return s.current;
  return 0;
}

/** True when the streak is alive but today has no activity yet (so it is "at risk" until the player plays). */
export function streakAtRisk(state: Partial<StreakState> | undefined, today: string): boolean {
  const s = { ...EMPTY_STREAK, ...state };
  return s.lastActiveDate !== null && s.lastActiveDate !== today && displayStreak(s, today) > 0;
}
