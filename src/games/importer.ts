import { Chess } from 'chess.js';
import { speedOf } from '../coach/mistakes';
import type { ImportRow } from '../progress/db';
import { onDevice, whoIs, type Keep } from './importStore';

export type Site = 'chesscom' | 'lichess' | 'pgn';

export interface ImportedGame {
  id: string;
  white: string;
  black: string;
  whiteElo: number | null;
  blackElo: number | null;
  /** '1-0', '0-1', '1/2-1/2' or '*'. */
  result: string;
  date: string;
  /** The PGN TimeControl tag, e.g. "600+5". */
  tc?: string;
  /** UCI moves from the standard start. */
  moves: string[];
  /** Full moves played, known without replaying the game. */
  turns: number;
  /** The side the player had, or null when the name did not match either player. */
  you: 'w' | 'b' | null;
}

export const validUser = (u: string) => /^[A-Za-z0-9_-]{2,30}$/.test(u.trim());

/** A pasted or downloaded PGN file holds one or many games; each starts at its [Event tag. */
export const splitPgn = (text: string): string[] =>
  text.replace(/\r/g, '').split(/\n\s*\n(?=\[[A-Za-z]+ ")/).map((s) => s.trim()).filter(Boolean);

const elo = (v: string | undefined) => (v && /^\d{3,4}$/.test(v) ? Number(v) : null);

/** One PGN game. Variants, set-up positions and games shorter than four plies are skipped (null). */
/** The game's date, or nothing: a PGN without one says "????.??.??". */
const day = (h: Record<string, string | null | undefined>): string => { const d = (h.UTCDate ?? h.Date ?? '').replace(/\./g, '-'); return /^\d{4}-\d\d-\d\d$/.test(d) ? d : ''; };

export function parseGame(pgn: string, username = ''): ImportedGame | null {
  try {
    const c = new Chess();
    c.loadPgn(pgn);
    const h = c.getHeaders();
    if (h.FEN || (h.Variant && h.Variant !== 'Standard')) return null;
    const moves = c.history({ verbose: true }).map((m) => m.from + m.to + (m.promotion ?? ''));
    if (moves.length < 4) return null;
    const me = username.trim().toLowerCase();
    const white = h.White ?? '?';
    const black = h.Black ?? '?';
    return {
      id: h.Link ?? (h.Site?.startsWith('http') ? h.Site : `${white}-${black}-${h.UTCDate ?? h.Date ?? ''}-${h.UTCTime ?? ''}-${moves.join('')}`),
      white,
      black,
      whiteElo: elo(h.WhiteElo),
      blackElo: elo(h.BlackElo),
      result: ['1-0', '0-1', '1/2-1/2'].includes(h.Result ?? '') ? (h.Result as string) : '*',
      date: day(h),
      moves,
      turns: Math.ceil(moves.length / 2),
      tc: h.TimeControl,
      you: me && white.toLowerCase() === me ? 'w' : me && black.toLowerCase() === me ? 'b' : null,
    };
  } catch {
    return null;
  }
}

export const parseGames = (text: string, username = ''): ImportedGame[] =>
  splitPgn(text).map((g) => parseGame(g, username)).filter((g): g is ImportedGame => g !== null);

/** One game read from its tags alone. Replaying thousands of games would freeze a phone, so `moves` is worked out
 *  the first time someone asks for it. */
export function listGame(pgn: string, username: string): ImportedGame | null {
  const h: Record<string, string> = {};
  for (const [, k, v] of pgn.matchAll(/^\[(\w+) "([^"]*)"\]/gm)) h[k] = v;
  if (h.FEN || (h.Variant && h.Variant !== 'Standard')) return null;
  const text = pgn.replace(/^\[.*$/gm, '').replace(/\{[^}]*\}/g, '');
  const turns = Number([...text.matchAll(/(\d+)\./g)].pop()?.[1] ?? 0);
  if (turns < 2 || !h.White || !h.Black || (turns === 2 && !parseGame(pgn))) return null; // under four half-moves
  const me = username.trim().toLowerCase();
  let moves: string[] | undefined;
  return {
    id: h.Link ?? (h.Site?.startsWith('http') ? h.Site : `${h.White}-${h.Black}-${h.UTCDate ?? h.Date ?? ''}-${h.UTCTime ?? text.replace(/\s+/g, '')}`), // with no time of day, the moves tell two games apart
    white: h.White,
    black: h.Black,
    whiteElo: elo(h.WhiteElo),
    blackElo: elo(h.BlackElo),
    result: ['1-0', '0-1', '1/2-1/2'].includes(h.Result ?? '') ? h.Result : '*',
    date: day(h),
    tc: h.TimeControl,
    turns,
    you: me && h.White.toLowerCase() === me ? 'w' : me && h.Black.toLowerCase() === me ? 'b' : null,
    get moves() { return (moves ??= parseGame(pgn)?.moves ?? []); },
  };
}

/** How long one request may stay silent before it counts as failed. */
const SILENT_MS = 30_000;

/** Up to three tries, waiting longer each time (with some randomness, so many players do not all ask again at once).
 *  A request that hangs is cut off. With `whole`, the body is downloaded inside the same try and time limit. */
async function get(url: string, signal?: AbortSignal, headers?: Record<string, string>, whole = true): Promise<Response> {
  for (let tries = 1; ; tries++) {
    let wait = 1000 * tries;
    const stop = new AbortController();
    const cancel = () => stop.abort();
    if (signal?.aborted) cancel();
    signal?.addEventListener('abort', cancel);
    const timer = setTimeout(cancel, SILENT_MS);
    let streaming = false;
    try {
      const r = await fetch(url, { signal: stop.signal, headers });
      if ((r.status !== 429 && r.status < 500) || tries === 3) {
        streaming = !whole && r.ok;
        return whole && r.ok ? new Response(await r.arrayBuffer(), r) : r;
      }
      if (r.status === 429) wait = url.includes('lichess.org') ? 60_000 : 5000; // asked too fast; Lichess wants a full minute of quiet
    } catch (e) {
      if (tries === 3 || signal?.aborted) throw e;
    } finally {
      clearTimeout(timer);
      if (!streaming) signal?.removeEventListener('abort', cancel); // a stream keeps it, so leaving the screen still stops the download
    }
    await new Promise<void>((resolve,reject)=>{
      const cancel=()=>{clearTimeout(timer);signal?.removeEventListener('abort',cancel);reject(new DOMException('Aborted','AbortError'));};
      const timer=setTimeout(()=>{signal?.removeEventListener('abort',cancel);resolve();},wait*(0.75+Math.random()/2));
      if(signal?.aborted)cancel();else signal?.addEventListener('abort',cancel,{once:true});
    });
  }
}

/** The next piece of a long download, or an error when nothing arrives for too long. */
async function nextPiece(reader: ReadableStreamDefaultReader<Uint8Array>): Promise<ReadableStreamReadResult<Uint8Array>> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      reader.read(),
      new Promise<never>((_, fail) => { timer = setTimeout(() => { void reader.cancel(); fail(new Error('network')); }, SILENT_MS); }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

/** Lichess sends a whole history as one long download: read the games out of it as they arrive. */
async function readStream(r: Response, take: (pgn: string) => void, heard: () => void): Promise<void> {
  const reader = r.body!.getReader();
  const text = new TextDecoder();
  let rest = '';
  for (;;) {
    const { done, value } = await nextPiece(reader);
    rest += text.decode(value, { stream: !done });
    const parts = splitPgn(done ? rest : `${rest}|`); // the mark keeps a trailing blank line from being trimmed away
    rest = done ? '' : parts.pop()!.slice(0, -1);
    parts.forEach(take);
    if (done) return;
    heard();
  }
}

const TAGS = 'Event|Site|Link|Date|UTCDate|UTCTime|White|Black|Result|WhiteElo|BlackElo|TimeControl|Variant|FEN';
const LESS = new RegExp(`^\\[(?!(?:${TAGS}) )\\w+ .*\\n`, 'gm');
/** Without the clock times and the tags nobody reads: a fifth of the size. */
const slim = (pgn: string): string => pgn.replace(/\r/g, '').replace(LESS, '').replace(/\{[^}]*\}/g, '').replace(/\d+\.\.\./g, '').replace(/ {2,}/g, ' ');
const startOf = (pgn: string): number => {
  const tag = (k: string) => new RegExp(`^\\[${k} "([^"]*)"`, 'm').exec(pgn)?.[1] ?? '';
  return Date.parse(`${tag('UTCDate').replace(/\./g, '-')}T${tag('UTCTime')}Z`) || 0;
};
/** A month's games, newest first by their own clocks: Chess.com does not promise an order inside the file. */
const newestFirst = (pgns: string[]): string[] => pgns.map((p) => ({ p, at: startOf(p) })).reverse().sort((a, b) => b.at - a.at).map(({ p }) => p);
/** A month is closed once it was read well after its last day. The current one is always read again. */
const closed = (month: string, readAt: string): boolean => /^\d{4}\/\d\d$/.test(month) && new Date(Date.parse(readAt) - 2 * 864e5).toISOString().slice(0, 7).replace('-', '/') > month;
const BATCH = 200;

/** Every one of a player's public games, newest first. Both sites are slow with a long history (Chess.com sends a month
 *  at a time, Lichess a steady stream), so `onSome` hears the list as it grows, starting with what this device kept from
 *  last time; only what is missing is downloaded, and a broken download goes on where it stopped.
 *  Throws Error('notfound') for an unknown name, Error('partial') when some games never loaded (the rest were already
 *  handed to `onSome`) and Error('network') when there is nothing to show. */
export async function fetchGames(site: Exclude<Site, 'pgn'>, username: string, onSome?: (games: ImportedGame[]) => void, signal?: AbortSignal, keep: Keep = onDevice): Promise<ImportedGame[]> {
  const user = username.trim(), who = whoIs(site, user);
  const read = (pgns: string[]) => pgns.map((p) => listGame(p, user)).filter((g): g is ImportedGame => g !== null);
  const put = (part: string, pgn: string) => keep.put({ key: `${who}/${part}`, who, at: new Date().toISOString(), pgn });
  const old = await keep.parts(who);
  let list = (): ImportedGame[] => [];
  /** Kept games, newest part first, with a pause after each part: ten thousand games would freeze a phone for seconds. */
  const readBack = async (rows: ImportRow[], add: (row: ImportRow) => void) => {
    for (const [i, row] of rows.sort((x, y) => y.key.localeCompare(x.key)).entries()) {
      signal?.throwIfAborted();
      add(row);
      if (!i || i === rows.length - 1) onSome?.(list());
      await new Promise((r) => setTimeout(r));
    }
  };
  try {
    if (site === 'lichess') {
      const stretches = old.filter((r) => r.pgn); // named after their newest and oldest game
      let front: ImportedGame[] = [];
      const back: ImportedGame[] = [], known = new Set<string>();
      list = () => [...front, ...back];
      await readBack(stretches, (r) => { for (const g of read(splitPgn(r.pgn))) { if(!known.has(g.id)){back.push(g); known.add(g.id);} } });
      const save = async (pgns: string[]) => { for (let i = 0; i < pgns.length; i += BATCH) { const some = pgns.slice(i, i + BATCH); await put(`${String(startOf(some[0])).padStart(14, '0')}/${startOf(some.at(-1)!)}`, some.map(slim).join('\n\n')); } };
      /** One download. What comes in at the back is saved on the way; new games at the front only once there is no gap behind them. */
      const pull = async (range: string, atFront: boolean) => {
        const r = await get(`https://lichess.org/api/games/user/${encodeURIComponent(user)}?moves=true&tags=true${range}`, signal, { Accept: 'application/x-chess-pgn' }, false);
        if (r.status === 404) throw new Error('notfound');
        if (!r.ok) throw new Error('network');
        let raw: string[] = [], told = list().length;
        const saving: Promise<unknown>[] = [];
        try {
          await readStream(r, (pgn) => {
            const game = listGame(pgn, user);
            if (game && known.has(game.id)) return;
            raw.push(pgn);
            if (game) { known.add(game.id); if (atFront) front = [...front, game]; else back.push(game); }
          }, () => {
            if (list().length >= told + 20) { told = list().length; onSome?.(list()); }
            if (!atFront && raw.length >= BATCH) { saving.push(save(raw)); raw = []; }
          });
        } catch (e) {
          if (!atFront) await save(raw); // go on from here next time
          throw e;
        }
        await Promise.all([...saving, save(raw)]);
      };
      if (stretches.length) await pull(`&since=${Number(stretches[0].key.split('/')[1])}`, true);
      if (!old.some((r) => r.key === `${who}/end`)) {
        await pull(stretches.length ? `&until=${Number(stretches.at(-1)!.key.split('/')[2]) + 999}` : '', false);
        await put('end', '');
      }
      onSome?.(list());
      return list();
    }
    const months = new Map<string, ImportedGame[]>();
    list = () => { const seen=new Set<string>(); return [...months].sort((x,y)=>y[0].localeCompare(x[0])).flatMap(([,g])=>g).filter(g=>{if(seen.has(g.id))return false;seen.add(g.id);return true;}); };
    await readBack(old, (r) => months.set(r.key.slice(who.length + 1), read(newestFirst(splitPgn(r.pgn)))));
    const a = await get(`https://api.chess.com/pub/player/${encodeURIComponent(user.toLowerCase())}/games/archives`, signal);
    if (a.status === 404) throw new Error('notfound');
    if (!a.ok) throw new Error('network');
    const archives: string[] = ((await a.json()) as { archives?: string[] }).archives ?? [];
    let lost = 0;
    let inRow = 0; // three months lost in a row means the connection is gone: stop asking
    for (const url of [...new Set(archives)].reverse()) {
      signal?.throwIfAborted();
      if(typeof url!=='string'||!/^https:\/\/api\.chess\.com\/pub\/player\/[^/]+\/games\/\d{4}\/\d{2}$/.test(url)){lost++;continue;}
      const month = url.split('/').slice(-2).join('/');
      const had = old.find((r) => r.key === `${who}/${month}`);
      if (had && closed(month, had.at)) continue;
      try {
        const r = await get(`${url}/pgn`, signal);
        if (!r.ok) throw new Error('network');
        const pgns = splitPgn(await r.text());
        months.set(month, read(newestFirst(pgns)));
        await put(month, pgns.map(slim).join('\n\n'));
        inRow = 0;
        onSome?.(list());
      } catch (e) {
        lost++;
        if (++inRow === 3 || signal?.aborted) throw e;
      }
    }
    if (lost) throw new Error('network');
    return list();
  } catch (e) {
    if (e instanceof Error && e.message === 'notfound') throw e;
    if (list().length) { onSome?.(list()); throw new Error('partial', { cause: e }); }
    throw new Error('network', { cause: e });
  }
}

export const GAME_TYPES = ['bullet', 'blitz', 'rapid', 'classical', 'daily'] as const;
export const SORTS = ['newest', 'oldest', 'longest', 'shortest', 'strongest'] as const;
export interface Pick { q: string; type: '' | (typeof GAME_TYPES)[number]; result: '' | 'won' | 'lost' | 'drew'; side: '' | 'w' | 'b'; sort: (typeof SORTS)[number] }
export const ALL_GAMES: Pick = { q: '', type: '', result: '', side: '', sort: 'newest' };

/** The type each site would call it. Daily is "1/604800" on Chess.com and "-" on Lichess. Chess.com has no classical,
 *  and Lichess draws its lines at 8 and 25 minutes. */
export function typeOf(g: ImportedGame, site: Site): (typeof GAME_TYPES)[number] | undefined {
  if (/\/|days? per move/.test(g.tc ?? '') || (site === 'lichess' && g.tc === '-')) return 'daily';
  const m = site === 'lichess' && /^(\d+)\+(\d+)$/.exec(g.tc ?? '');
  if (m) { const s = Number(m[1]) + 40 * Number(m[2]); return s < 180 ? 'bullet' : s < 480 ? 'blitz' : s < 1500 ? 'rapid' : 'classical'; }
  const speed = speedOf(g.tc) as (typeof GAME_TYPES)[number] | undefined;
  return site === 'chesscom' && speed === 'classical' ? 'rapid' : speed;
}

const resultOf = (g: ImportedGame) => (g.result === '*' ? '' : g.result === '1/2-1/2' ? 'drew' : (g.result === '1-0') === ((g.you ?? 'w') === 'w') ? 'won' : 'lost');
const theirs = (g: ImportedGame) => ((g.you ?? 'w') === 'w' ? g.blackElo : g.whiteElo) ?? 0;

/** The games that match, in the order asked for. `games` arrive newest first. */
export function pickGames(games: ImportedGame[], site: Site, p: Pick): ImportedGame[] {
  const q = p.q.trim().toLowerCase();
  const out = games.filter((g) => (!q || ((g.you ?? 'w') === 'w' ? g.black : g.white).toLowerCase().includes(q))
    && (!p.type || typeOf(g, site) === p.type) && (!p.result || resultOf(g) === p.result) && (!p.side || (g.you ?? 'w') === p.side));
  if (p.sort === 'oldest') out.reverse();
  if (p.sort === 'longest') out.sort((a, b) => b.turns - a.turns);
  if (p.sort === 'shortest') out.sort((a, b) => a.turns - b.turns);
  if (p.sort === 'strongest') out.sort((a, b) => theirs(b) - theirs(a));
  return out;
}
