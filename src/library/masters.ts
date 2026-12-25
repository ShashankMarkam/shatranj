/** Lichess's masters database: about three million games between strong players, open to everyone and readable from any page. */
const HOST = 'https://explorer.lichess.ovh/masters';

export interface MasterRow { id: string; white: string; black: string; whiteElo: number; blackElo: number; winner: 'white' | 'black' | null; year: number }
export interface MasterMove { uci: string; san: string; white: number; draws: number; black: number }
export interface Masters { total: number; moves: MasterMove[]; games: MasterRow[] }

interface Raw {
  white: number; draws: number; black: number;
  moves: MasterMove[];
  topGames?: { id: string; winner: 'white' | 'black' | null; year: number; white: { name: string; rating: number }; black: { name: string; rating: number } }[];
}

/** "Kasparov, Garry" the way everybody says it. */
export const lastFirst = (s: string): string => s.split(/, ?/).reverse().join(' ').trim();

export async function mastersAt(fen: string, signal?: AbortSignal): Promise<Masters> {
  const r = await fetch(`${HOST}?fen=${encodeURIComponent(fen)}&moves=5&topGames=12`, { signal });
  if (!r.ok) throw new Error(String(r.status));
  const d = (await r.json()) as Raw;
  return {
    total: d.white + d.draws + d.black,
    moves: d.moves.map(({ uci, san, white, draws, black }) => ({ uci, san, white, draws, black })),
    games: (d.topGames ?? []).map((g) => ({ id: g.id, white: lastFirst(g.white.name), black: lastFirst(g.black.name), whiteElo: g.white.rating, blackElo: g.black.rating, winner: g.winner, year: g.year })),
  };
}

/** The score of one of those games, as PGN text. */
export async function masterPgn(id: string): Promise<string> {
  if (!/^[A-Za-z0-9]{8}$/.test(id)) throw new Error('id');
  const r = await fetch(`${HOST}/pgn/${id}`);
  if (!r.ok) throw new Error(String(r.status));
  return r.text();
}
