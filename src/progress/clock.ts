import { localDate } from './dates';

/** The one place the app reads "today". In dev builds a debug panel can move the date forward to test
 *  streaks and freezes; production builds ignore the offset entirely. */
const KEY = 'shatranj-debug-day-offset';
export const CLOCK_EVENT = 'shala-clock';

export function dayOffset(): number {
  if (!import.meta.env.DEV) return 0;
  try {
    return Number(localStorage.getItem(KEY)) || 0;
  } catch {
    return 0;
  }
}

export function setDayOffset(days: number): void {
  if (!import.meta.env.DEV) return;
  try {
    if (days === 0) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, String(days));
  } catch {
    /* storage blocked: the offset just stays 0 */
  }
  window.dispatchEvent(new Event(CLOCK_EVENT));
}

export function now(): Date {
  return new Date(Date.now() + dayOffset() * 86_400_000);
}

/** Today as a local YYYY-MM-DD, including the dev offset. */
export function today(): string {
  return localDate(now());
}
