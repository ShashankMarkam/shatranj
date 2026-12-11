export interface StreakState {
  current: number;
  best: number;
  lastActiveDate: string | null;
}

function dayBefore(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  const prev = new Date(Date.UTC(y, m - 1, d - 1));
  return prev.toISOString().slice(0, 10);
}

/** Streak after activity on `today` (a local YYYY-MM-DD). Pure; no freezes in v1. */
export function nextStreak(prev: StreakState | undefined, today: string): StreakState {
  const last = prev?.lastActiveDate ?? null;
  let current: number;
  if (last === today) current = prev?.current ?? 1;
  else if (last !== null && last === dayBefore(today)) current = (prev?.current ?? 0) + 1;
  else current = 1;
  return { current, best: Math.max(prev?.best ?? 0, current), lastActiveDate: today };
}
