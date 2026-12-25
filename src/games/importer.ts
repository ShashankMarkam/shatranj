import { Chess } from 'chess.js';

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
  text.replace(/\r/g, '').split(/\n\s*\n(?=\[Event )/).map((s) => s.trim()).filter(Boolean);

const elo = (v: string | undefined) => (v && /^\d{3,4}$/.test(v) ? Number(v) : null);

/** One PGN game. Variants, set-up positions and games shorter than four plies are skipped (null). */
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
      date: (h.UTCDate ?? h.Date ?? '').replace(/\./g, '-'),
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
    id: h.Link ?? `${h.White}-${h.Black}-${h.UTCDate ?? h.Date ?? ''}-${h.UTCTime ?? ''}`,
    white: h.White,
    black: h.Black,
    whiteElo: elo(h.WhiteElo),
    blackElo: elo(h.BlackElo),
    result: ['1-0', '0-1', '1/2-1/2'].includes(h.Result ?? '') ? h.Result : '*',
    date: (h.UTCDate ?? h.Date ?? '').replace(/\./g, '-'),
    tc: h.TimeControl,
    turns,
    you: me && h.White.toLowerCase() === me ? 'w' : me && h.Black.toLowerCase() === me ? 'b' : null,
    get moves() { return (moves ??= parseGame(pgn)?.moves ?? []); },
  };
}

const LICHESS_LIMIT = 20;

async function get(url: string, signal?: AbortSignal): Promise<Response> {
  const r = await fetch(url, { signal });
  if (r.status !== 429) return r; // asked too fast: wait once and try again
  await new Promise((done) => setTimeout(done, 5000));
  return fetch(url, { signal });
}

/** A player's public games, newest first: every one from Chess.com, the latest from Lichess. Chess.com sends one month
 *  at a time, so `onSome` hears the list as it grows. Throws Error('notfound') for an unknown name and Error('network') for any other failure. */
export async function fetchGames(site: Exclude<Site, 'pgn'>, username: string, onSome?: (games: ImportedGame[]) => void, signal?: AbortSignal): Promise<ImportedGame[]> {
  const user = username.trim();
  try {
    if (site === 'lichess') {
      const r = await fetch(`https://lichess.org/api/games/user/${encodeURIComponent(user)}?max=${LICHESS_LIMIT}&moves=true&tags=true`, { headers: { Accept: 'application/x-chess-pgn' }, signal });
      if (r.status === 404) throw new Error('notfound');
      if (!r.ok) throw new Error('network');
      return parseGames(await r.text(), user);
    }
    const a = await get(`https://api.chess.com/pub/player/${encodeURIComponent(user.toLowerCase())}/games/archives`, signal);
    if (a.status === 404) throw new Error('notfound');
    if (!a.ok) throw new Error('network');
    const archives: string[] = ((await a.json()) as { archives?: string[] }).archives ?? [];
    const out: ImportedGame[] = [];
    for (const url of [...archives].reverse()) {
      const r = await get(`${url}/pgn`, signal);
      if (!r.ok) throw new Error('network');
      for (const g of splitPgn(await r.text()).reverse()) {
        const game = listGame(g, user);
        if (game) out.push(game);
      }
      onSome?.(out.slice());
    }
    return out;
  } catch (e) {
    throw e instanceof Error && e.message === 'notfound' ? e : new Error('network');
  }
}
