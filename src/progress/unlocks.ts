import type { Unit } from '../chess/exercise/types';

export type UnitStatus = 'locked' | 'open' | 'done' | 'testedOut';

/** The only things stored: lessons finished and unit-test results. Status is always worked out from these. */
export interface UnitFacts {
  completedLessons: ReadonlySet<string>;
  testPassed: ReadonlySet<string>;
  testedOut: ReadonlySet<string>;
}

const isFinished = (s: UnitStatus) => s === 'done' || s === 'testedOut';

/** Brief section 17: unit 1 of the start level is open; a unit opens when the one before it is done or tested out;
 *  a unit is done when all its lessons are finished or its test is passed. Levels below the start level stay open
 *  for review (they just do not unlock anything or earn a badge until finished). */
export function unitStatuses(units: readonly Unit[], facts: UnitFacts, startLevel: number | null): Map<string, UnitStatus> {
  const start = startLevel ?? 1;
  const out = new Map<string, UnitStatus>();
  let previousFinished = false;
  let reachedStart = false;
  for (const u of units) {
    let status: UnitStatus;
    if (facts.testedOut.has(u.id)) status = 'testedOut';
    else if (facts.testPassed.has(u.id) || (u.lessonIds.length > 0 && u.lessonIds.every((id) => facts.completedLessons.has(id)))) status = 'done';
    else if (u.level < start) status = 'open';
    else {
      if (!reachedStart) previousFinished = true;
      status = previousFinished ? 'open' : 'locked';
    }
    if (u.level >= start) reachedStart = true;
    out.set(u.id, status);
    previousFinished = isFinished(status);
  }
  return out;
}

/** The unit to continue: the first unit at or after the start level that is not finished and not locked. */
export function currentUnitId(units: readonly Unit[], statuses: Map<string, UnitStatus>, startLevel: number | null): string | null {
  const start = startLevel ?? 1;
  return units.find((u) => u.level >= start && statuses.get(u.id) === 'open')?.id ?? null;
}

/** Level badges: a level is earned when every one of its units is done or tested out. */
export function earnedLevels(units: readonly Unit[], statuses: Map<string, UnitStatus>): number[] {
  const levels = [...new Set(units.map((u) => u.level))];
  return levels.filter((l) => {
    const inLevel = units.filter((u) => u.level === l);
    return inLevel.length > 0 && inLevel.every((u) => isFinished(statuses.get(u.id) ?? 'locked'));
  });
}

/** A passed test-out marks this unit and every earlier unit of its level. */
export function testOutSet(unit: Unit, units: readonly Unit[]): string[] {
  return units.filter((u) => u.level === unit.level && u.order <= unit.order).map((u) => u.id);
}
