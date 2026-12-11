import type { IconName } from '../app/Icon';

/** What the app knows about the player, used to decide which stamps are earned. */
export interface StampSnapshot {
  lessons: number; // distinct lessons completed
  perfectLessons: number;
  bestStreak: number;
  xp: number;
  ratingImported: boolean;
}

export interface StampDef {
  id: string;
  icon: IconName;
  /** Earned automatically from the snapshot. Undefined: earned by an event, or not buildable yet. */
  earned?: (s: StampSnapshot) => boolean;
  /** Needs a feature that is not built yet; shown locked with a "soon" note. */
  soon?: boolean;
}

export const STAMPS: StampDef[] = [
  { id: 'first-lesson', icon: 'kitaab', earned: (s) => s.lessons >= 1 },
  { id: 'perfect-lesson', icon: 'tick', earned: (s) => s.perfectLessons >= 1 },
  { id: 'lessons-3', icon: 'chai', earned: (s) => s.lessons >= 3 },
  { id: 'lessons-10', icon: 'board', earned: (s) => s.lessons >= 10 },
  { id: 'streak-3', icon: 'diya', earned: (s) => s.bestStreak >= 3 },
  { id: 'streak-7', icon: 'diya', earned: (s) => s.bestStreak >= 7 },
  { id: 'streak-30', icon: 'kalash', earned: (s) => s.bestStreak >= 30 },
  { id: 'xp-100', icon: 'goti', earned: (s) => s.xp >= 100 },
  { id: 'xp-500', icon: 'goti', earned: (s) => s.xp >= 500 },
  { id: 'rating-imported', icon: 'stamp', earned: (s) => s.ratingImported },
  { id: 'dark-mode', icon: 'chand' },
  { id: 'hindi', icon: 'kamal' },
  { id: 'first-puzzle', icon: 'patang', soon: true },
  { id: 'unit-done', icon: 'ghoda', soon: true },
  { id: 'first-game', icon: 'ghoda', soon: true },
  { id: 'first-review', icon: 'board', soon: true },
];

export const STAMP_IDS = STAMPS.map((s) => s.id);
export function findStamp(id: string): StampDef | undefined {
  return STAMPS.find((s) => s.id === id);
}
