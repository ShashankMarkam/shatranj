import { Chess } from 'chess.js';
import { toUci } from '../chess/moves';
import { GREATS, greatById, type Great } from '../content/greats';
import { unpack } from './codec';
import { lastFirst, masterPgn } from './masters';
import { nameOf } from './players';

export type ShelfKind = 'title' | 'cand' | 'event';
export interface Shelf { id: string; kind: ShelfKind; title: string; year: number; place: string; n: number; players: Record<string, number> }
export interface MasterGame {
  /** A famous game's own id, shelf id and line number ("wc1972.5"), or "m:" and a Lichess id. */
  id: string;
  white: string;
  black: string;
  year: string;
  round: string;
  result: 'w' | 'b' | 'd';
  whiteElo: number;
  blackElo: number;
  moves: string[];
}

const V = 'v1'; // the files are cached for good: a new build goes in a new folder
const cache = new Map<string, Promise<unknown>>();
function once<T>(f: string, read: (r: Response) => Promise<T>): Promise<T> {
  let p = cache.get(f) as Promise<T> | undefined;
  if (!p) {
    p = fetch(`${import.meta.env.BASE_URL}library/${V}/${f}`).then((r) => { if (!r.ok || r.headers.get('content-type')?.includes('text/html')) throw new Error(f); return read(r); });
    p.catch(() => cache.delete(f)); // back online: try again
    cache.set(f, p);
  }
  return p;
}

export const loadShelves = (): Promise<Shelf[]> => once('index.json', async (r) => ((await r.json()) as { shelves: Shelf[] }).shelves);

export function parseShelf(id: string, text: string): MasterGame[] {
  return text.split('\n').filter(Boolean).map((l, i) => {
    const [white, black, year, round, result, we, be, packed] = l.split('\t');
    return { id: `${id}.${i}`, white, black, year, round, result: result as MasterGame['result'], whiteElo: Number(we) || 0, blackElo: Number(be) || 0, moves: unpack(packed) };
  });
}
export const loadShelf = (id: string): Promise<MasterGame[]> => once(`${id}.txt`, async (r) => parseShelf(id, await r.text()));

function fromGreat(great: Great): MasterGame {
  const c = new Chess();
  return { ...great, year: String(great.year), round: '', whiteElo: 0, blackElo: 0, moves: great.moves.split(' ').map((san) => toUci(c.move(san))) };
}
let whole: Promise<MasterGame[]> | null = null;
/** Every game once. The famous ones come as themselves, with their stories, not as a line in an event. */
export function loadAll(): Promise<MasterGame[]> {
  whole ??= (async () => {
    const games = (await Promise.all((await loadShelves()).map((s) => loadShelf(s.id)))).flat();
    const greats: MasterGame[] = [];
    for (const g of GREATS) { greats.push(fromGreat(g)); await new Promise((go) => setTimeout(go)); } // a slow phone can draw in between
    const told = new Set(greats.map((g) => g.moves.join('')));
    return [...greats, ...games.filter((g) => !told.has(g.moves.join('')))];
  })();
  whole.catch(() => { whole = null; });
  return whole;
}
/** Any game by its id, or null when there is none. */
export async function findGame(id: string): Promise<MasterGame | null> {
  const great = greatById(id);
  if (great) return fromGreat(great);
  if (id.startsWith('m:')) {
    const c = new Chess();
    c.loadPgn(await masterPgn(id.slice(2)));
    const h = c.getHeaders();
    return {
      id, white: lastFirst(h.White), black: lastFirst(h.Black), year: (h.Date ?? '').slice(0, 4), round: '', result: h.Result === '1-0' ? 'w' : h.Result === '0-1' ? 'b' : 'd',
      whiteElo: Number(h.WhiteElo) || 0, blackElo: Number(h.BlackElo) || 0, moves: c.history({ verbose: true }).map(toUci),
    };
  }
  const [shelf, n] = id.split('.');
  return /^[a-z0-9]+$/.test(shelf) ? (await loadShelf(shelf))[Number(n)] ?? null : null;
}

export const fold = (s: string): string => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/** Does `text` hold every word typed? */
export const has = (text: string, query: string): boolean => { const f = fold(text); return fold(query).split(/\s+/).every((w) => f.includes(w)); };

/** Everyone in the library whose name fits, the most games first. Files spell some players two ways; they are one person here. */
export function playersOf(shelves: Shelf[], query = ''): { name: string; n: number }[] {
  const all = new Map<string, number>();
  for (const s of shelves) for (const [n, k] of Object.entries(s.players)) all.set(nameOf(n), (all.get(nameOf(n)) ?? 0) + k);
  return [...all].filter(([n]) => has(n, query)).map(([name, n]) => ({ name, n })).sort((a, b) => b.n - a.n);
}
/** One player's games, newest first. */
export async function gamesOf(shelves: Shelf[], name: string): Promise<MasterGame[]> {
  const mine = await Promise.all(shelves.filter((s) => Object.keys(s.players).some((n) => nameOf(n) === name)).map((s) => loadShelf(s.id)));
  return mine.flat().filter((g) => nameOf(g.white) === name || nameOf(g.black) === name).sort((a, b) => b.year.localeCompare(a.year));
}
