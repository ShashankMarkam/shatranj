import { db } from './db';
import { localDate } from './dates';
import { nextStreak } from './streak';
import { lessonXp } from './xp';
import { getLesson } from '../content/loadLesson';
import { awardStamps } from '../stamps/award';

export interface Recorded {
  xp: number;
  replay: boolean;
  newStamps: string[];
}

/** Save a finished lesson: progress, today's XP, the streak, then any stamps it earned. Never throws. */
export async function recordLesson(lessonId: string, mistakes: number): Promise<Recorded> {
  const perfect = mistakes === 0;
  try {
    const lesson = getLesson(lessonId);
    const today = localDate();
    const settings = await db.settings.get('main');
    const goal = settings?.dailyGoal ?? 1;
    const existing = await db.progress.get(lessonId);
    const replay = !!existing;
    const xp = lessonXp(perfect, replay);

    await db.transaction('rw', [db.progress, db.daily, db.streak], async () => {
      await db.progress.put({
        lessonId,
        unitId: lesson?.unitId ?? '',
        level: lesson?.level ?? 0,
        completedAt: existing?.completedAt ?? new Date().toISOString(),
        perfect: (existing?.perfect ?? false) || perfect,
        mistakes: existing ? Math.min(existing.mistakes, mistakes) : mistakes,
        xp: (existing?.xp ?? 0) + xp,
      });
      const day = await db.daily.get(today);
      const lessons = (day?.lessons ?? 0) + 1;
      await db.daily.put({
        date: today,
        xp: (day?.xp ?? 0) + xp,
        lessons,
        puzzles: day?.puzzles ?? 0,
        goalMet: lessons >= goal,
      });
      const prev = await db.streak.get('main');
      const next = nextStreak(prev, today);
      await db.streak.put({
        key: 'main',
        ...next,
        freezes: prev?.freezes ?? 0,
        freezeUsedDates: prev?.freezeUsedDates ?? [],
      });
    });
    return { xp, replay, newStamps: await awardStamps() };
  } catch {
    return { xp: 0, replay: false, newStamps: [] };
  }
}
