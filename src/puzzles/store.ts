import { db } from '../progress/db';
import { skillThemes } from '../progress/skills';
import { PUZZLE_BANDS } from './levels';
import { saveMissed } from './missed';
import { rateAttempt } from './rating';

export interface PuzzleItem {
  id: string;
  fen: string; // player to move
  solution: string[]; // player move, reply, player move, ...
  rating: number;
  themes: string[];
  popularity: number;
  nbPlays: number;
  gameUrl: string;
}

export interface ThemeInfo {
  id: string;
  file: string;
  count: number;
  perLevel: Record<string, number>;
  bytes: number;
  sha256: string;
}

export interface PuzzleIndex {
  generated: string;
  source: string;
  levelBands: [number, number][];
  themes: ThemeInfo[];
}

const base = () => `${import.meta.env.BASE_URL}puzzles/`;
let indexPromise: Promise<PuzzleIndex> | null = null;
const themeCache = new Map<string, Promise<PuzzleItem[]>>();

async function getJson<T>(file: string): Promise<T> {
  const res = await fetch(base() + file);
  if (!res.ok) throw new Error(`${file}: ${res.status}`);
  return (await res.json()) as T;
}

export function loadIndex(): Promise<PuzzleIndex> {
  indexPromise ??= getJson<PuzzleIndex>('index.json').catch((e) => {
    indexPromise = null; // allow a retry after going back online
    throw e;
  });
  return indexPromise;
}

/** A theme's puzzles, or an opening's when the id is `opening-<family>`. */
export function loadTheme(id: string): Promise<PuzzleItem[]> {
  let p = themeCache.get(id);
  if (!p) {
    p = getJson<PuzzleItem[]>(id.startsWith('opening-') ? `${id}.json` : `theme-${id}.json`).catch((e) => {
      themeCache.delete(id);
      throw e;
    });
    themeCache.set(id, p);
  }
  return p;
}

export function inLevel(items: PuzzleItem[], level: number): PuzzleItem[] {
  const band = PUZZLE_BANDS[level - 1];
  if (!band) return [];
  return items.filter((p) => p.rating >= band[0] && p.rating <= band[1]);
}

/** Next puzzles to play: ones not solved first-try yet (easiest first), then the rest. */
export function pickSession(items: PuzzleItem[], solved: Set<string>, size = 10): PuzzleItem[] {
  const sorted = [...items].sort((a, b) => a.rating - b.rating || a.id.localeCompare(b.id));
  const fresh = sorted.filter((p) => !solved.has(p.id));
  const seen = sorted.filter((p) => solved.has(p.id));
  return [...fresh, ...seen].slice(0, size);
}

/** The puzzles closest to a rating, ones not solved yet first, served easiest first. */
export function nearest(items: PuzzleItem[], solved: Set<string>, rating: number, size = 10): PuzzleItem[] {
  const far = (p: PuzzleItem) => (solved.has(p.id) ? 1e5 : 0) + Math.abs(p.rating - rating);
  return [...items].sort((a, b) => far(a) - far(b)).slice(0, size).sort((a, b) => a.rating - b.rating);
}

/** Ids of puzzles the player has solved on the first try. */
export async function solvedIds(): Promise<Set<string>> {
  const rows = await db.puzzleLog.toArray().catch(() => []);
  return new Set(rows.filter((r) => r.correct).map((r) => r.puzzleId));
}

/** Record an attempt and update the puzzle rating. Pass the puzzle when it was missed so it can be replayed from Practice. */
export async function logPuzzle(puzzleId: string, correct: boolean, puzzle?: PuzzleItem): Promise<{ rating: number; delta: number } | null> {
  try {
    if (puzzle && !correct) await saveMissed(puzzle);
    const change = puzzle ? await rateAttempt(puzzle.rating, correct) : null;
    await db.puzzleLog.add({ puzzleId, at: new Date().toISOString(), correct, ...(puzzle && { themes: skillThemes(puzzle.themes) }), ...(change ? { ratingAfter: change.rating, delta: change.delta } : {}) });
    return change;
  } catch {
    return null; /* progress is a nicety; never block the puzzle */
  }
}

let placementPromise: Promise<Record<number, PuzzleItem[]>> | null = null;
export function loadPlacement(): Promise<Record<number, PuzzleItem[]>> {
  placementPromise ??= getJson<Record<number, PuzzleItem[]>>('placement.json').catch((e) => {
    placementPromise = null;
    throw e;
  });
  return placementPromise;
}
