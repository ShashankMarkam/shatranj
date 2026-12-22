import { checkStamps } from '../stamps/award';
import { addDailyActivity } from './recordLesson';
import { db } from './db';
import { today } from './clock';
import { XP } from './xp';
import { track } from '../analytics/track';

/** Practice puzzles solved in a day that make the day count for the streak (brief section 17). */
export const PUZZLES_FOR_STREAK = 5;

/** A practice puzzle solved on the first try: +2 XP; the fifth solved puzzle of the day counts for the streak.
 *  Placement puzzles are not recorded here. Never throws. */
export async function recordPuzzleSolved(): Promise<void> {
  void track('puzzle_done', 'solved');
  try {
    const day = await db.daily.get(today());
    const solvedAfter = (day?.puzzles ?? 0) + 1;
    await addDailyActivity({ xp: XP.practicePuzzle, puzzles: 1 }, solvedAfter >= PUZZLES_FOR_STREAK);
    void checkStamps();
  } catch {
    /* progress is a nicety; never block the puzzle */
  }
}
