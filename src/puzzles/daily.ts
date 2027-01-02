import { freshOnly, type PuzzleItem } from './store';
import { db } from '../progress/db';

/** A stable number from a date string, so the same day gives the same puzzle on every device. */
export function dayHash(date: string): number {
  let h = 2166136261;
  for (let i = 0; i < date.length; i++) {
    h ^= date.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Today's puzzle: one pick from the level's pool, the same for everyone that day. */
export function pickDaily(pool: readonly PuzzleItem[], date: string, seen = new Set<string>()): PuzzleItem | null {
  const eligible = freshOnly([...pool].sort((a,b)=>a.id.localeCompare(b.id)), seen);
  if (!eligible.length) return null;
  const sorted = [...eligible].sort((a, b) => a.id.localeCompare(b.id));
  return sorted[dayHash(date) % sorted.length];
}

/** Keep a date's assignment stable after its first opening; never choose a previously seen position. */
export async function dailyChoice(pool: readonly PuzzleItem[], date: string, persist = false): Promise<PuzzleItem | null> {
  const key = 'daily-puzzle:' + date;
  const read = async () => {
    const [kept, log, synced] = await Promise.all([db.meta.get(key),db.puzzleLog.toArray(),db.meta.get('seen-puzzles')]);
    if (kept) { try { return JSON.parse(kept.value) as PuzzleItem; } catch { /* rebuild */ } }
    const seen = new Set([...(synced?.value.split(' ') ?? []), ...log.flatMap(r=>[r.puzzleId,...(r.positionKey?[r.positionKey]:[])])]);
    const puzzle = pickDaily(pool, date, seen);
    if (puzzle && persist) await db.meta.put({key,value:JSON.stringify(puzzle)});
    return puzzle;
  };
  return persist ? db.transaction('rw',[db.meta,db.puzzleLog],read) : read();
}
