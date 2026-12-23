import { db } from './db';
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
export async function addDailyActivity(add: { xp?: number; lessons?: number; puzzles?: number; reviews?: number }, countsForStreak: boolean): Promise<{ goalJustMet: boolean }> {
  const today = getToday();
  const settings = await db.settings.get('main');
  const goal = settings?.dailyGoal ?? 1;
  let goalJustMet = false;
  await db.transaction('rw', [db.daily, db.streak], async () => {
    const day = await db.daily.get(today);
    const lessons = (day?.lessons ?? 0) + (add.lessons ?? 0);
    const puzzles = (day?.puzzles ?? 0) + (add.puzzles ?? 0);
    // Practice sets of 10 puzzles count as one toward the daily goal (brief section 17).
    const goalMet = lessons + Math.floor(puzzles / 10) >= goal;
    goalJustMet = goalMet && !day?.goalMet;
    await db.daily.put({ ...day, date: today, xp: (day?.xp ?? 0) + (add.xp ?? 0), lessons, puzzles, reviews: (day?.reviews ?? 0) + (add.reviews ?? 0), goalMet });
    if (countsForStreak) {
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
    const existing = await db.progress.get(lessonId);
    const replay = !!existing;
    const xp = lessonXp(perfect, replay);
    const before = await loadPath();

    await db.progress.put({
      lessonId,
      unitId: unit?.id ?? '',
      level: unit?.level ?? 0,
      completedAt: existing?.completedAt ?? new Date().toISOString(),
      perfect: (existing?.perfect ?? false) || perfect,
      mistakes: existing ? Math.min(existing.mistakes, mistakes) : mistakes,
      xp: (existing?.xp ?? 0) + xp,
    });
    const { goalJustMet } = await addDailyActivity({ xp, lessons: 1 }, true);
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
