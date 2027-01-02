import { db, type Scan, type Slip } from '../progress/db';
import { instanceKey, noteKey, pastGames } from '../games/past';
import { areasOf, type Area } from './diagnose';
import { scoreToCp, winPercent } from '../engine/score';

/** How fast a game was, from "600+5" (seconds) or "10+0" (minutes). */
export function speedOf(tc: string | undefined, minutes = false): string | undefined {
  const m = /^(\d+)(?:\+(\d+))?$/.exec(tc ?? '');
  if (!m) return undefined;
  // the same cut-offs as online play, so one time control has one name everywhere
  const base = Number(m[1]) * (minutes ? 60 : 1);
  if (base >= 86400) return 'daily';
  const total = base + 40 * Number(m[2] ?? 0);
  return total < 180 ? 'bullet' : total < 480 ? 'blitz' : total < 1500 ? 'rapid' : 'classical';
}

export const SOURCES = ['bot', 'online', 'lichess', 'chesscom', 'pgn'] as const;
export type Source = (typeof SOURCES)[number];
export const SPEEDS = ['bullet', 'blitz', 'rapid', 'classical', 'daily'] as const;

/** One game with the mistakes found in it. `name` is a bot's id when the game was against a bot. */
export interface MistakeGame { key: string; at: string; you: 'w' | 'b'; result: Scan['result']; source: Source; speed?: string; name: string; lostWin?: boolean; slips: Slip[] }

export interface Filter { source?: Source; speed?: string; area?: Area; phase?: Slip['phase'] }

/** The games and mistakes that pass, newest first. A game with nothing left is dropped. */
export function filterMistakes(games: MistakeGame[], f: Filter): MistakeGame[] {
  return games
    .filter((g) => (!f.source || g.source === f.source) && (!f.speed || g.speed === f.speed) && (f.area !== 'convert' || g.lostWin))
    .map((g) => ({ ...g, slips: g.slips.filter((s) => (!f.phase || s.phase === f.phase) && (!f.area || f.area === 'convert' || areasOf({ slips: [s] }).has(f.area))) }))
    .filter((g) => g.slips.length > 0);
}

export interface DrillItem { key: string; you: 'w' | 'b'; slip: Slip }
/** What to practise next: the mistakes not fixed yet, those in your weak area first, then the newest games first. */
export function toFix(games: MistakeGame[], area?: Area): DrillItem[] {
  const all = games.flatMap((g) => g.slips.filter((s) => !s.fixed && s.fen && s.played && s.line?.length).map((slip) => ({ key: g.key, you: g.you, slip })));
  const first = new Set(area ? filterMistakes(games, { area }).flatMap((g) => g.slips) : []);
  return [...all.filter((x) => first.has(x.slip)), ...all.filter((x) => !first.has(x.slip))];
}

const WAS_WON = 80; // percent: about three and a half pawns
/** The wins that got away: in each such game, the last mistake you made while still winning. Those not won back yet come first. */
export function letGo(games: MistakeGame[]): DrillItem[] {
  const all = games.filter((g) => g.lostWin).flatMap((g) => {
    const slip = g.slips.filter((s) => {
      if (!s.fen || !s.played || !s.score) return false;
      const white = winPercent(scoreToCp(s.score));
      return (g.you === 'w' ? white : 100 - white) >= WAS_WON;
    }).at(-1);
    return slip ? [{ key: g.key, you: g.you, slip }] : [];
  });
  return [...all.filter((x) => !x.slip.fixed), ...all.filter((x) => x.slip.fixed)];
}

/** Every game Sheru has read that still has a mistake to show. Games deleted from the history are left out. */
export async function loadMistakes(): Promise<MistakeGame[]> {
  const [notes, games] = await Promise.all([db.notes.toArray(), pastGames()]);
  const mine = new Map(games.flatMap(g=>[[noteKey(g.moves),g],[instanceKey(g.id),g]] as const));
  const modern = new Set(notes.filter(n=>n.scan&&(n.key.startsWith("local:")||n.key.startsWith("online:"))).map(n=>n.key));
  return notes.flatMap((n): MistakeGame[] => {
    const s = n.scan;
    if (s?.v !== 2 || !s.slips.length) return [];
    const base = { key: n.key, at: s.at, you: s.you, result: s.result, slips: s.slips, lostWin: s.lostWin };
    if (s.from) return [{ ...base, source: s.from, speed: s.speed, name: s.opp ?? '?' }];
    const g = mine.get(n.key);
    if (!g || (n.key!==instanceKey(g.id) && modern.has(instanceKey(g.id)))) return [];
    return [{ ...base, source: g.speed ? 'online' : 'bot', speed: g.speed ?? speedOf(g.tc, true), name: g.speed ? g.name || g.botId : g.botId }];
  }).sort((a, b) => b.at.localeCompare(a.at));
}

/** You found a good move yourself. Matched by the position and your move, however the game is filed. */
export async function markFixed(fen: string, played: string): Promise<void> {
  await db.notes.toCollection().modify((n) => { for (const s of n.scan?.slips ?? []) if (s.fen === fen && s.played === played) s.fixed = true; });
}
