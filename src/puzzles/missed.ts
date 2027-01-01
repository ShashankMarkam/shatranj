import { db, type PuzzleLogRow, type PuzzleRow } from '../progress/db';
import type { PuzzleItem } from './store';

export const MISSED_LIMIT = 30;

/** Ids of puzzles whose most recent attempt was wrong, newest miss first (brief section 14.8: the last 30). */
export function missedIds(log: readonly PuzzleLogRow[], limit = MISSED_LIMIT): string[] {
  const latest = new Map<string, PuzzleLogRow>();
  for (const row of log) {
    if (row.outcome === "assisted" || row.outcome === "revealed") continue;
    const prev = latest.get(row.puzzleId);
    if (!prev || row.at > prev.at || (row.at === prev.at && (row.seq ?? 0) > (prev.seq ?? 0))) latest.set(row.puzzleId, row);
  }
  return [...latest.values()]
    .filter((r) => !r.correct && (!r.outcome || r.outcome === 'missed'))
    .sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : (b.seq ?? 0) - (a.seq ?? 0)))
    .slice(0, limit)
    .map((r) => r.puzzleId);
}

/** Keep the one puzzle position a miss needs to be replayed; nothing else about the attempt is stored. */
export async function saveMissed(p: PuzzleItem): Promise<void> {
  try {
    const row: PuzzleRow = { id: p.id, fen: p.fen, solution: p.solution, rating: p.rating, themes: p.themes, popularity: p.popularity, nbPlays: p.nbPlays, gameUrl: p.gameUrl, bucket: 'practice-1' };
    await db.puzzles.put(row);
  } catch {
    /* a nicety; never block the puzzle */
  }
}

export async function loadMissed(limit = MISSED_LIMIT): Promise<PuzzleItem[]> {
  const ids = missedIds(await db.puzzleLog.toArray(), limit);
  if (!ids.length) return [];
  const [rows,log,cards]=await Promise.all([db.puzzles.bulkGet(ids),db.puzzleLog.toArray(),db.reviewCards.toArray()]);
  return ids.flatMap((id,i)=>{
    const r=rows[i];
    if(r)return [{id:r.id,fen:r.fen,solution:r.solution,rating:r.rating,themes:r.themes,popularity:r.popularity,nbPlays:r.nbPlays,gameUrl:r.gameUrl}];
    // Fresh account devices sync the mistake log and review position, not the full puzzle cache.
    const last=log.filter(r=>r.puzzleId===id&&r.positionKey).sort((a,b)=>b.at.localeCompare(a.at))[0];
    const card=cards.find(c=>c.unitId==='puzzle'&&last?.positionKey===c.fen.split(' ').slice(0,4).join(' ')+'|'+c.line.join(' '));
    return card?[{id,fen:card.fen,solution:card.line,rating:0,themes:last?.themes??[],popularity:0,nbPlays:0,gameUrl:''}]:[];
  });
}
