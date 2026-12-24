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
      tc: h.TimeControl,
      you: me && white.toLowerCase() === me ? 'w' : me && black.toLowerCase() === me ? 'b' : null,
    };
  } catch {
    return null;
  }
}

export const parseGames = (text: string, username = ''): ImportedGame[] =>
  splitPgn(text).map((g) => parseGame(g, username)).filter((g): g is ImportedGame => g !== null);

const LIMIT = 20;

/** The player's latest public games. Throws Error('notfound') for an unknown name and Error('network') for any other failure. */
export async function fetchGames(site: Exclude<Site, 'pgn'>, username: string): Promise<ImportedGame[]> {
  const user = username.trim();
  try {
    if (site === 'lichess') {
      const r = await fetch(`https://lichess.org/api/games/user/${encodeURIComponent(user)}?max=${LIMIT}&moves=true&tags=true`, { headers: { Accept: 'application/x-chess-pgn' } });
      if (r.status === 404) throw new Error('notfound');
      if (!r.ok) throw new Error('network');
      return parseGames(await r.text(), user);
    }
    const a = await fetch(`https://api.chess.com/pub/player/${encodeURIComponent(user.toLowerCase())}/games/archives`);
    if (a.status === 404) throw new Error('notfound');
    if (!a.ok) throw new Error('network');
    const archives: string[] = ((await a.json()) as { archives?: string[] }).archives ?? [];
    const out: ImportedGame[] = [];
    // Newest month first, two months at most; a month can hold hundreds of games.
    for (const url of archives.slice(-2).reverse()) {
      const r = await fetch(`${url}/pgn`);
      if (!r.ok) throw new Error('network');
      out.push(...parseGames(await r.text(), user).reverse());
      if (out.length >= LIMIT) break;
    }
    return out.slice(0, LIMIT);
  } catch (e) {
    throw e instanceof Error && e.message === 'notfound' ? e : new Error('network');
  }
}
