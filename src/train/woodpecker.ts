import { db } from '../progress/db';
import type { PuzzleItem } from '../puzzles/store';

export const CYCLES = 7;
export const SET_SIZE = 20;

export interface Cycle { ms: number; solved: number; at: string }
export interface WoodSet { items: PuzzleItem[]; cycles: Cycle[] }

/** A fixed set near `rating`: your own recent misses first, then the rest spread across the nearby puzzles. */
export function buildSet(pool: Record<number, PuzzleItem[]>, missed: PuzzleItem[], rating: number, size = SET_SIZE): PuzzleItem[] {
  const chosen = new Map<string, PuzzleItem>();
  for (const p of missed) if (chosen.size < Math.floor(size / 4)) chosen.set(p.id, p);
  const rest = Object.values(pool).flat().filter((p) => !chosen.has(p.id)).sort((a, b) => Math.abs(a.rating - rating) - Math.abs(b.rating - rating) || a.id.localeCompare(b.id));
  for (const p of rest) { if (chosen.size >= size) break; chosen.set(p.id, p); }
  return [...chosen.values()].sort((a, b) => a.rating - b.rating || a.id.localeCompare(b.id));
}

/** The time to beat next: three quarters of the last cycle. The first cycle has no target. */
export function targetMs(cycles: Cycle[]): number | null {
  return cycles.length ? Math.round(cycles[cycles.length - 1].ms * 0.75) : null;
}

export async function loadWood(): Promise<WoodSet | null> {
  try {
    const row = await db.meta.get('woodpecker');
    return row ? (JSON.parse(row.value) as WoodSet) : null;
  } catch { return null; }
}

export async function saveWood(w: WoodSet): Promise<void> {
  try { await db.meta.put({ key: 'woodpecker', value: JSON.stringify(w) }); } catch { /* a nicety; the cycle just is not kept */ }
}

export const fmtMs = (ms: number): string => `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, '0')}`;
