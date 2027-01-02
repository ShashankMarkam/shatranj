import { db } from './db';
import { addDailyActivity } from './recordLesson';
import { diffPath, loadPath, type PathChange } from './facts';
import { testOutSet } from './unlocks';
import { findUnit, ALL_UNITS } from '../content/levels';
import { XP } from './xp';

export interface TestRecorded extends PathChange {
  xp: number;
  firstPass: boolean;
}

/** Save a unit-test result. A pass marks the unit done (or, from a locked unit, "tested out" along with every
 *  earlier unit of the level). The +20 XP is paid on the first pass only. Never throws. */
export async function recordUnitTest(unitId: string, score: number, passed: boolean, testOut: boolean): Promise<TestRecorded> {
  try {
    const unit = findUnit(unitId);
    if (!unit) return { xp: 0, firstPass: false };
    const before = await loadPath();
    // one transaction: two tabs must not both see a first pass, and a pass never lands half saved
    const { xp, alreadyFinished } = await db.transaction('rw', [db.units, db.daily, db.streak, db.settings], async () => {
    const prior = await db.units.get(unitId);
    const alreadyFinished = prior?.status === 'done' || prior?.status === 'testedOut' || before.statuses.get(unitId) === 'done' || before.statuses.get(unitId) === 'testedOut';
    const testBest = Math.max(prior?.testBest ?? 0, score);
    let xp = 0;
    if (passed) {
      const ids = testOut ? testOutSet(unit, ALL_UNITS) : [unitId];
      for (const id of ids) {
        const u = findUnit(id)!;
        const row = await db.units.get(id);
        const status = testOut ? 'testedOut' : 'done';
        // Never downgrade a unit that is already finished.
        if (row?.status === 'done' || row?.status === 'testedOut') {
          if (id === unitId && testBest > (row.testBest ?? -1)) await db.units.put({ ...row, testBest });
          continue;
        }
        await db.units.put({ unitId: id, level: u.level, status, testBest: id === unitId ? testBest : row?.testBest });
      }
      if (!alreadyFinished) {
        xp = XP.unitTest;
        await addDailyActivity({ xp }, false);
      }
    } else {
      await db.units.put({ unitId, level: unit.level, status: prior?.status ?? 'open', testBest });
    }
    return { xp, alreadyFinished };
    });
    const change = passed ? await diffPath(before, await loadPath()) : {};
    return { xp, firstPass: passed && !alreadyFinished, ...change };
  } catch {
    return { xp: 0, firstPass: false };
  }
}
