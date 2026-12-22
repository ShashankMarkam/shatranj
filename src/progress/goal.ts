export interface Goal { target: number; /** The date to reach it by, YYYY-MM-DD. */ by: string; /** The rating you had when you set it. */ from: number; /** The day you set it, YYYY-MM-DD. */ setOn?: string }

/** Add whole months to a local date, YYYY-MM-DD. */
export function addMonths(date: string, months: number): string {
  const [y, m, d] = date.split('-').map(Number);
  const out = new Date(Date.UTC(y, m - 1 + months, d));
  return out.toISOString().slice(0, 10);
}

/** How far you have come towards the goal, and whether that matches the time used so far. */
export function goalProgress(goal: Goal, rating: number, now: Date): { pct: number; onTrack: boolean } {
  const span = goal.target - goal.from;
  const pct = span <= 0 ? 100 : Math.max(0, Math.min(100, Math.round(((rating - goal.from) / span) * 100)));
  const start = goal.setOn ? new Date(`${goal.setOn}T00:00:00`).getTime() : null;
  const end = new Date(`${goal.by}T00:00:00`).getTime();
  const used = start && end > start ? Math.max(0, Math.min(1, (now.getTime() - start) / (end - start))) : 0;
  return { pct, onTrack: pct >= Math.round(used * 100) };
}
