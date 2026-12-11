import { db } from '../progress/db';
import { STAMPS, type StampSnapshot } from './catalog';

export async function loadSnapshot(): Promise<StampSnapshot> {
  const [progress, streak, daily, rating] = await Promise.all([
    db.progress.toArray(),
    db.streak.get('main'),
    db.daily.toArray(),
    db.rating.get('main'),
  ]);
  return {
    lessons: progress.length,
    perfectLessons: progress.filter((p) => p.perfect).length,
    bestStreak: streak?.best ?? 0,
    xp: daily.reduce((n, d) => n + d.xp, 0),
    ratingImported: !!rating,
  };
}

/** Give a stamp if the player does not have it yet. Returns true when it is new. */
export async function grantStamp(id: string): Promise<boolean> {
  if (await db.badges.get(id)) return false;
  await db.badges.put({ id, earnedAt: new Date().toISOString() });
  return true;
}

/** Check every automatic stamp against the player's progress; returns the ids earned just now. Never throws. */
export async function awardStamps(): Promise<string[]> {
  try {
    const snap = await loadSnapshot();
    const fresh: string[] = [];
    for (const s of STAMPS) {
      if (s.earned?.(snap) && (await grantStamp(s.id))) fresh.push(s.id);
    }
    return fresh;
  } catch {
    return [];
  }
}

/** Stamp earned by doing something once (switching theme, language). Never throws. */
export async function grantEventStamp(id: string): Promise<string[]> {
  try {
    return (await grantStamp(id)) ? [id] : [];
  } catch {
    return [];
  }
}
