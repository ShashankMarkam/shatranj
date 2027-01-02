import { totals } from '../sync/merge';
import { db, type ActivityCounts } from './db';
import { today as getToday } from './clock';
import { nextStreak } from './streak';
import { lessonXp } from './xp';
import { findUnit } from '../content/levels';
import { unitOfLesson } from '../review/queue';
import { awardStamps } from '../stamps/award';
import { diffPath, loadPath, type PathChange } from './facts';
import { updateSettings } from './settings';
import { track } from '../analytics/track';

export interface Recorded extends PathChange {
  xp: number;
  replay: boolean;
  newStamps: string[];
  /** True when this lesson was the one that met today's daily goal. */
  goalJustMet: boolean;
}

const EMPTY: Recorded = { xp: 0, replay: false, newStamps: [], goalJustMet: false };

/** Add today's activity to the daily row and the streak. `counts` is false for activity that must not extend the streak. */
export async function addDailyActivity(add: { xp?: number; lessons?: number; puzzles?: number; reviews?: number }, countsForStreak: boolean | ((day: ActivityCounts) => boolean)): Promise<{ goalJustMet: boolean }> {
  const today = getToday();
  const settings = await db.settings.get('main');
  const goal = settings?.dailyGoal ?? 1;
  let goalJustMet = false;
  // Per-install UUID shared by tabs; account databases remain separate.
  let device = 'local';
  try { device = localStorage.getItem('shatranj:activity-device') ?? crypto.randomUUID(); localStorage.setItem('shatranj:activity-device',device); } catch { /* storage unavailable */ }
  await db.transaction('rw', [db.daily, db.streak], async () => {
    const day = await db.daily.get(today);
    const baseline = day?.baseline ?? {xp:day?.xp ?? 0, lessons:day?.lessons ?? 0, puzzles:day?.puzzles ?? 0,reviews:day?.reviews ?? 0};
    const parts = {...day?.parts};
    const old = parts[device] ?? {xp:0,lessons:0,puzzles:0,reviews:0};
    parts[device]={xp:old.xp+(add.xp??0),lessons:old.lessons+(add.lessons??0),puzzles:old.puzzles+(add.puzzles??0),reviews:(old.reviews??0)+(add.reviews??0)};
    const tally=totals(baseline,parts);
    const goalMet = tally.lessons + Math.floor(tally.puzzles / 10) + Math.floor((tally.reviews ?? 0) / 10) >= goal;
    goalJustMet = goalMet && !day?.goalMet;
    await db.daily.put({date:today,...tally,baseline,parts,goalMet});
    // judged on the tally just written, so two finishes at once cannot both miss the day's threshold
    if (typeof countsForStreak === 'function' ? countsForStreak(tally) : countsForStreak) {
      const prev = await db.streak.get('main');
      await db.streak.put({ key: 'main', ...nextStreak(prev, today) });
    }
  });
  return { goalJustMet };
}

/** Save a finished lesson: progress, today's XP, the streak, unit unlocks and stamps. Never throws. */
export async function recordLesson(lessonId: string, mistakes: number): Promise<Recorded> {
  const perfect = mistakes === 0;
  try {
    const unit = findUnit(unitOfLesson(lessonId));
    const before = await loadPath();
    const {xp,replay,goalJustMet}=await db.transaction("rw",[db.progress,db.daily,db.streak,db.settings],async()=>{
    const existing = await db.progress.get(lessonId);
    const replay = !!existing;
    const cap=lessonXp(true,false)+lessonXp(true,true);
    const xp = Math.min(lessonXp(perfect,replay),Math.max(0,cap-(existing?.xp??0)));
    await db.progress.put({
      lessonId,
      unitId: unit?.id ?? '',
      level: unit?.level ?? 0,
      completedAt: existing?.completedAt ?? new Date().toISOString(),
      perfect: (existing?.perfect ?? false) || perfect,
      mistakes: existing ? Math.min(existing.mistakes, mistakes) : mistakes,
      xp: (existing?.xp ?? 0) + xp,
    });
    const { goalJustMet } = await addDailyActivity({ xp, lessons: replay ? 0 : 1 }, !replay || xp > 0);
    return {xp,replay,goalJustMet};
    });
    void track('lesson_done', lessonId);
    const change = await diffPath(before, await loadPath());

    // Ask the browser to keep our data once, after the first finished lesson (brief section 7.3).
    const settings = await db.settings.get('main');
    if (!replay && settings?.persisted === undefined && typeof navigator !== 'undefined' && navigator.storage?.persist) {
      const persisted = await navigator.storage.persist().catch(() => false);
      await updateSettings({ persisted });
    }
    return { xp, replay, newStamps: await awardStamps(), goalJustMet, ...change };
  } catch {
    return EMPTY;
  }
}
