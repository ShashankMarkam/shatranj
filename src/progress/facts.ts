import { db } from './db';
import { ALL_UNITS, MAX_GUIDED_LEVEL } from '../content/levels';
import { earnedLevels, unitStatuses, type UnitStatus } from './unlocks';

export interface PathState {
  statuses: Map<string, UnitStatus>;
  startLevel: number;
  completedLessons: Set<string>;
}

/** Read what is saved and work out every unit's status. Status itself is never stored. */
export async function loadPath(): Promise<PathState> {
  const [progress, rows, settings] = await Promise.all([db.progress.toArray(), db.units.toArray(), db.settings.get('main')]);
  const completedLessons = new Set(progress.map((p) => p.lessonId));
  // Guided lessons exist up to MAX_GUIDED_LEVEL; a player rated above that starts at the last guided level.
  const startLevel = Math.min(settings?.startLevel ?? 1, MAX_GUIDED_LEVEL);
  const statuses = unitStatuses(
    ALL_UNITS,
    {
      completedLessons,
      testPassed: new Set(rows.filter((r) => r.status === 'done').map((r) => r.unitId)),
      testedOut: new Set(rows.filter((r) => r.status === 'testedOut').map((r) => r.unitId)),
    },
    startLevel,
  );
  return { statuses, startLevel, completedLessons };
}

export interface PathChange {
  unitDone?: string;
  unlocked?: string;
  levelBadge?: number;
}

const finished = (s: UnitStatus | undefined) => s === 'done' || s === 'testedOut';

/** What changed between two path states: a unit finished, the next one opened, a level badge earned. */
export async function diffPath(before: PathState, after: PathState): Promise<PathChange> {
  const change: PathChange = {};
  for (const u of ALL_UNITS) {
    const b = before.statuses.get(u.id);
    const a = after.statuses.get(u.id);
    if (!finished(b) && finished(a) && !change.unitDone) change.unitDone = u.id;
    if (b === 'locked' && a === 'open' && !change.unlocked) change.unlocked = u.id;
  }
  for (const level of earnedLevels(ALL_UNITS, after.statuses)) {
    const id = `level-${level}`;
    if (!(await db.badges.get(id))) {
      await db.badges.put({ id, earnedAt: new Date().toISOString() });
      change.levelBadge = level;
    }
  }
  return change;
}
