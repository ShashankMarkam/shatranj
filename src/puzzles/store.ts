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
  if (p) { themeCache.delete(id); themeCache.set(id,p); }
  if (!p) {
    p = getJson<PuzzleItem[]>(id.startsWith('opening-') ? `${id}.json` : `theme-${id}.json`).catch((e) => {
      themeCache.delete(id);
      throw e;
    });
    themeCache.set(id, p);
    while(themeCache.size > 8) themeCache.delete(themeCache.keys().next().value!);
  }
  return p;
}

export function inLevel(items: PuzzleItem[], level: number): PuzzleItem[] {
  const band = PUZZLE_BANDS[level - 1];
  if (!band) return [];
  return items.filter((p) => p.rating >= band[0] && p.rating <= band[1]);
}

export const positionKey = (p: PuzzleItem) => p.fen.split(' ').slice(0,4).join(' ') + '|' + p.solution.join(' ');
export function freshOnly(items: readonly PuzzleItem[], seen: Set<string>): PuzzleItem[] {
  const unique = new Set<string>(), ids = new Set<string>();
  const boards = new Set([...seen].map((k) => k.split('|')[0]));
  return items.filter(p=>{const k=positionKey(p).split('|')[0]; if(seen.has(p.id)||boards.has(k)||unique.has(k)||ids.has(p.id)) return false; unique.add(k);ids.add(p.id);return true;});
}
/** Standard practice draws unseen puzzles only. Misses are handled by the review queue. */
export function pickSession(items: PuzzleItem[], seen: Set<string>, size = 10): PuzzleItem[] {
  return freshOnly([...items].sort((a,b)=>a.rating-b.rating||a.id.localeCompare(b.id)),seen).slice(0,size);
}
export function nearest(items: PuzzleItem[], seen: Set<string>, rating: number, size = 10): PuzzleItem[] {
  return freshOnly([...items].sort((a,b)=>Math.abs(a.rating-rating)-Math.abs(b.rating-rating)),seen).slice(0,size).sort((a,b)=>a.rating-b.rating);
}
export async function solvedIds(): Promise<Set<string>> {
  const rows = await db.puzzleLog.toArray().catch(()=>[]);
  return new Set(rows.filter(r=>r.correct).flatMap(r=>[r.puzzleId,...(r.positionKey?[r.positionKey]:[])]));
}
export async function seenIds(): Promise<Set<string>> {
  const rows = await db.puzzleLog.toArray().catch(()=>[]);
  const synced = (await db.meta.get('seen-puzzles').catch(()=>undefined))?.value.split(' ') ?? []; // tried on another device
  return new Set([...synced, ...rows.flatMap(r=>[r.puzzleId,...(r.positionKey?[r.positionKey]:[])])]);
}

/** Record only a fresh attempt toward rating; a deliberate mistake replay is un-rated. */
export async function logPuzzle(puzzleId:string,correct:boolean,puzzle?:PuzzleItem,options:{review?:boolean;outcome?:'clean'|'missed'|'assisted'|'revealed'}={}):Promise<{rating:number;delta:number}|null> {
  try {
    const outcome=options.outcome ?? (correct?'clean':'missed');
    if(puzzle && outcome==='missed') await saveMissed(puzzle);
    return await db.transaction('rw',[db.puzzleLog,db.settings,db.meta],async()=>{
      const key=puzzle?positionKey(puzzle):undefined;
      const previous = await db.puzzleLog.filter(r=>r.puzzleId===puzzleId || (!!key&&r.positionKey===key)).first();
      const elsewhere = (await db.meta.get('seen-puzzles'))?.value.split(' ').includes(puzzleId);
      const review=options.review===true || !!previous || !!elsewhere;
      const change=puzzle && !review && (outcome==='clean'||outcome==='missed')?await rateAttempt(puzzle.rating,correct):null;
      await db.puzzleLog.add({puzzleId,at:new Date().toISOString(),correct,outcome,review,...(key&&{positionKey:key}),...(puzzle&&{themes:skillThemes(puzzle.themes)}),...(change?{ratingAfter:change.rating,delta:change.delta}:{})});
      return change;
    });
  } catch { return null; }
}

let placementPromise: Promise<Record<number, PuzzleItem[]>> | null = null;
export function loadPlacement(): Promise<Record<number, PuzzleItem[]>> {
  placementPromise ??= getJson<Record<number, PuzzleItem[]>>('placement.json').catch((e) => {
    placementPromise = null;
    throw e;
  });
  return placementPromise;
}
