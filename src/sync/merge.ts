import type { ActivityCounts, BadgeRow, DailyRow, OpeningRepRow, ProgressRow, PuzzleLogRow, RatingRow, StreakRow, UnitRow } from '../progress/db';
import type { ReviewCard } from '../review/queue';
import type { Card } from '../openings/srs';
import { mergeMarks, type Marks } from '../openings/gone';

/** What goes to the cloud. Device-only things (language, theme, sound, the puzzle cache, the dev clock) stay out. */
export interface Snapshot {
  v: 1;
  progress: ProgressRow[];
  units: UnitRow[];
  daily: DailyRow[];
  streak: StreakRow | null;
  badges: BadgeRow[];
  puzzleLog: Omit<PuzzleLogRow, 'seq'>[];
  openingRep: OpeningRepRow[];
  openingCards: Card[];
  openingMarks?: Marks;
  /** Ids of every puzzle ever tried. Never trimmed, so a new device does not offer them as new. */
  seen?: string[];
  reviewCards?: ReviewCard[];
  rating: RatingRow | null;
  /** Only used to skip onboarding on a new device. */
  profile: { onboarded: boolean; startLevel: number | null; dailyGoal: 1 | 3 | 5; displayName?: string; username?: string; avatar?: string; flair?: string; profileAt?: string; goalAt?: string } | null;
}

export const EMPTY: Snapshot = { v: 1, progress: [], units: [], daily: [], streak: null, badges: [], puzzleLog: [], openingRep: [], openingCards: [], rating: null, profile: null };
export const LOG_CAP = 3000;

/** Merge never removes anything: each rule keeps the "furthest" value, so merging in any order converges. */
function byKey<T>(a: T[], b: T[], key: (x: T) => string, pick: (x: T, y: T) => T): T[] {
  const m = new Map<string, T>();
  for (const x of [...a, ...b]) {
    const k = key(x);
    const old = m.get(k);
    m.set(k, old === undefined ? x : pick(old, x));
  }
  return [...m.entries()].sort(([x], [y]) => (x < y ? -1 : x > y ? 1 : 0)).map(([, v]) => v);
}

const RANK: Record<UnitRow['status'], number> = { locked: 0, open: 1, done: 2, testedOut: 2 };
const later = (x: string | null | undefined, y: string | null | undefined) => (x ?? '') >= (y ?? '');
const tie = <T,>(x: T, y: T): T => stable(x) >= stable(y) ? x : y;
const fields = (x?: ActivityCounts): ActivityCounts => ({ xp:x?.xp ?? 0, lessons:x?.lessons ?? 0, puzzles:x?.puzzles ?? 0, ...(x?.reviews !== undefined && {reviews:x.reviews}) });
const maxCounts = (x: ActivityCounts, y: ActivityCounts): ActivityCounts => ({ xp:Math.max(x.xp,y.xp), lessons:Math.max(x.lessons,y.lessons), puzzles:Math.max(x.puzzles,y.puzzles), ...((x.reviews !== undefined || y.reviews !== undefined) && {reviews:Math.max(x.reviews ?? 0,y.reviews ?? 0)}) });
export function totals(base: ActivityCounts, parts: Record<string,ActivityCounts>): ActivityCounts {
  return Object.values(parts).reduce((a,p) => ({xp:a.xp+p.xp,lessons:a.lessons+p.lessons,puzzles:a.puzzles+p.puzzles,reviews:(a.reviews??0)+(p.reviews??0)}),fields(base));
}
export function mergeDay(x: DailyRow, y: DailyRow): DailyRow {
  if (!x.parts && !y.parts) return {date:x.date,...maxCounts(x,y),goalMet:x.goalMet||y.goalMet};
  // A legacy version may only know the aggregate; don't count a copy twice.
  const baseline=maxCounts(x.baseline ?? (x.parts ? fields() : fields(x)), y.baseline ?? (y.parts ? fields() : fields(y)));
  const parts:Record<string,ActivityCounts>={...x.parts};
  for(const [id,c] of Object.entries(y.parts ?? {})) parts[id]=parts[id] ? maxCounts(parts[id],c) : c;
  return {date:x.date,...totals(baseline,parts),baseline,parts,goalMet:x.goalMet||y.goalMet};
}


export function merge(a: Snapshot, b: Snapshot): Snapshot {
  const daily = byKey(a.daily, b.daily, (r) => r.date, mergeDay);
  const streak = !a.streak || !b.streak ? (a.streak ?? b.streak) : recount(mergeStreak(a.streak, b.streak), daily);
  const marks = mergeMarks(a.openingMarks, b.openingMarks);
  const seen = [...new Set([...(a.seen ?? []), ...(b.seen ?? [])])].sort();
  return {
    v: 1,
    progress: byKey(a.progress, b.progress, (r) => r.lessonId, (x, y) => ({ ...tie(x,y), completedAt: x.completedAt <= y.completedAt ? x.completedAt : y.completedAt, perfect:x.perfect || y.perfect, mistakes:Math.min(x.mistakes,y.mistakes), xp:Math.max(x.xp,y.xp) })),
    units: byKey(a.units, b.units, (r) => r.unitId, (x, y) => {
      const win = RANK[x.status] === RANK[y.status] ? tie(x,y) : RANK[x.status] > RANK[y.status] ? x : y;
      const best = Math.max(x.testBest ?? -1, y.testBest ?? -1);
      return best >= 0 ? { ...win, testBest: best } : win;
    }),
    daily,
    streak,
    badges: byKey(a.badges, b.badges, (r) => r.id, (x, y) => (x.earnedAt <= y.earnedAt ? x : y)),
    // keyed by "time|puzzle", so the key order is time order and the newest LOG_CAP entries are the last ones
    puzzleLog: byKey(a.puzzleLog, b.puzzleLog, (r) => `${r.at}|${r.puzzleId}`, (x,y) => tie(x,y)).slice(-LOG_CAP),
    ...(Object.keys(marks).length > 0 && { openingMarks: marks }),
    ...(seen.length > 0 && { seen }),
    openingRep: byKey(a.openingRep, b.openingRep, (r) => r.famId, (x, y) => (x.addedAt === y.addedAt ? tie(x, y) : later(x.addedAt, y.addedAt) ? x : y)).filter((r) => !marks[`fam:${r.famId}`]?.gone),
    openingCards: byKey(a.openingCards, b.openingCards, (r) => r.id, (x, y) => (x.reps === y.reps ? tie(x, y) : x.reps > y.reps ? x : y)).filter((r) => !marks[r.id]?.gone),
    ...((a.reviewCards || b.reviewCards) && { reviewCards: byKey(a.reviewCards ?? [],b.reviewCards ?? [],r=>r.id,(x,y) => x.reps+x.lapses === y.reps+y.lapses ? tie(x,y) : x.reps+x.lapses > y.reps+y.lapses ? x : y) }),
    rating: !a.rating || !b.rating ? (a.rating ?? b.rating) : a.rating.readAt === b.rating.readAt ? tie(a.rating, b.rating) : later(a.rating.readAt, b.rating.readAt) ? a.rating : b.rating,
    profile: mergeProfile(a.profile, b.profile),
  };
}

/** Level and goal: this device wins once it is set up. Name, username and picture: the newest edit wins. */
function mergeProfile(a: Snapshot['profile'], b: Snapshot['profile']): Snapshot['profile'] {
  if (!a || !b) return a ?? b;
  const setup = a.goalAt !== b.goalAt ? (later(a.goalAt, b.goalAt) ? a : b) : a.onboarded ? a : b.onboarded ? b : a;
  const edit = later(a.profileAt, b.profileAt) ? a : b;
  return { onboarded: a.onboarded || b.onboarded, startLevel: setup.startLevel ?? a.startLevel ?? b.startLevel, dailyGoal: setup.dailyGoal, displayName: edit.displayName, username: edit.username, avatar: edit.avatar, flair: edit.flair, profileAt: edit.profileAt, ...((a.goalAt || b.goalAt) && { goalAt: setup.goalAt }) };
}

function mergeStreak(x: StreakRow, y: StreakRow): StreakRow {
  const win = x.lastActiveDate === y.lastActiveDate ? (x.current === y.current ? tie(x, y) : x.current > y.current ? x : y) : later(x.lastActiveDate, y.lastActiveDate) ? x : y;
  return { ...win, best: Math.max(x.best, y.best), freezeUsedDates: [...new Set([...x.freezeUsedDates, ...y.freezeUsedDates])].sort() };
}

/** The run of practice days ending at the last active one, from the merged days. It only ever raises the counter. */
function recount(s: StreakRow, daily: DailyRow[]): StreakRow {
  if (!s.lastActiveDate) return s;
  const days = new Map(daily.map((d) => [d.date, d]));
  const frozen = new Set(s.freezeUsedDates);
  let run = 0;
  for (let at = Date.parse(s.lastActiveDate); ; at -= 86_400_000) {
    const date = new Date(at).toISOString().slice(0, 10);
    const d = days.get(date);
    if (d && (d.lessons > 0 || d.puzzles >= 5 || (d.reviews ?? 0) >= 3)) run++;
    else if (!frozen.has(date)) break;
  }
  return run > s.current ? { ...s, current: run, best: Math.max(s.best, run) } : s;
}

/** Key-order-independent text, so two snapshots can be compared for "did anything change". */
export function stable(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(stable).join(',')}]`;
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>;
    return `{${Object.keys(o).filter((k) => o[k] !== undefined).sort().map((k) => `${JSON.stringify(k)}:${stable(o[k])}`).join(',')}}`;
  }
  return JSON.stringify(v);
}
