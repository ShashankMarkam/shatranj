// Turns each site's JSON into our normalised shape. Shared by the browser path and the
// Cloudflare function, so it must stay dependency-free. Returns null when the shape is unexpected.
import type { Perf, RatingResult, Site } from './types';

type Json = Record<string, unknown>;
const isObj = (v: unknown): v is Json => typeof v === 'object' && v !== null;
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);

function chesscomPerf(block: unknown): Perf | undefined {
  if (!isObj(block) || !isObj(block.last) || !isObj(block.record)) return undefined;
  const rating = num(block.last.rating);
  if (rating === null) return undefined;
  const games = (num(block.record.win) ?? 0) + (num(block.record.loss) ?? 0) + (num(block.record.draw) ?? 0);
  return { rating, games, provisional: games < 20 }; // Chess.com has no provisional flag
}

function lichessPerf(block: unknown): Perf | undefined {
  if (!isObj(block)) return undefined;
  const rating = num(block.rating);
  const games = num(block.games);
  if (rating === null || games === null) return undefined;
  return { rating, games, provisional: block.prov === true };
}

export type ParsedPerfs = { rapid?: Perf; blitz?: Perf } | { closed: true } | null;

export function parsePerfs(site: Site, json: unknown): ParsedPerfs {
  if (!isObj(json)) return null;
  if (site === 'lichess') {
    if (json.disabled === true || json.closed === true) return { closed: true };
    if (!isObj(json.perfs)) return null;
    return { rapid: lichessPerf(json.perfs.rapid), blitz: lichessPerf(json.perfs.blitz) };
  }
  return { rapid: chesscomPerf(json.chess_rapid), blitz: chesscomPerf(json.chess_blitz) };
}

export function buildResult(
  site: Site,
  username: string,
  perfs: { rapid?: Perf; blitz?: Perf },
  via: RatingResult['via'],
  now: Date = new Date(),
): RatingResult {
  const r: RatingResult = { site, username, fetchedAt: now.toISOString(), via };
  if (perfs.rapid) r.rapid = perfs.rapid;
  if (perfs.blitz) r.blitz = perfs.blitz;
  return r;
}

/** The only place the upstream URLs are built (browser and function both use it). */
export function upstreamUrl(site: Site, username: string): string {
  const u = encodeURIComponent(username.toLowerCase());
  return site === 'chesscom' ? `https://api.chess.com/pub/player/${u}/stats` : `https://lichess.org/api/user/${u}`;
}
