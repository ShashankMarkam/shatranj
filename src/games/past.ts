import { useKeptQuery } from '../ui/useKeptQuery';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import type { TFunction } from 'i18next';
import { Chess } from 'chess.js';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type GameRow, type SideNote } from '../progress/db';
import type { Reason, Speed } from '../live/game';
import { playUci } from '../chess/moves';
import { setLastGame, type FinishedGame } from '../engine/lastGame';
import { nameAt, type OpeningsData } from '../openings/data';
import { ratedBots } from '../rating/history';
import { useAccount } from '../sync/account';
import { COMPLETE, syncOnline } from './online';

/** A finished game of either kind. Online ones have a `speed`; `from` and `to` are your rating before and after (an estimate for bot games). */
export interface PastGame extends Omit<GameRow, 'id'> {
  id: number | string;
  speed?: Speed;
  rated?: boolean;
  from?: number;
  to?: number;
  /** From the review, once you have looked at the game. */
  acc?: SideNote;
  theirAcc?: SideNote;
}

/** The name a review is kept under: the same moves always get the same marks, whoever played them. */
export const instanceKey = (id: string | number):string => typeof id==="number" ? "local:"+id : "online:"+id;
export const noteKey = (moves: string[], start?: string): string => (start && !start.startsWith('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w') ? `${start}|` : '') + moves.join('');

/** Every finished game, newest first: bot games from this device and your online games. */
export async function pastGames(): Promise<PastGame[]> {
  const [bots, online, notes] = await Promise.all([db.games.toArray(), db.online.toArray(), db.notes.toArray()]);
  const note = new Map(notes.map((n) => [n.key, n]));
  const all: PastGame[] = [...ratedBots(bots) as PastGame[], ...online.map((g) => ({ ...g, fav: note.get(g.id)?.fav }))];
  for (const g of all) {
    const n = note.get(noteKey(g.moves));
    if (n) [g.acc, g.theirAcc] = g.you === 'w' ? [n.w, n.b] : [n.b, n.w];
  }
  return all.sort((a, b) => b.at.localeCompare(a.at));
}

/** `pastGames`, kept fresh. The first time on a device it waits for the online ones, so the list never fills up in jumps. */
export function useGames(): PastGame[] | undefined {
  const { signedIn } = useAccount();
  const [ready, setReady] = useState(false);
  const known = useLiveQuery(() => db.meta.get(COMPLETE).then((m) => !!m), []);
  useEffect(() => {
    if (!signedIn) return;
    let live = true;
    const done = () => { if (live) setReady(true); };
    void syncOnline().then(done);
    const id = setTimeout(done, 5000);
    return () => { live = false; clearTimeout(id); };
  }, [signedIn]);
  const games = useKeptQuery('games', pastGames);
  return !signedIn || ready || known ? games : undefined;
}

/** A past game in the shape the review reads. */
export const toFinished = (g: PastGame): FinishedGame => ({ historyId:g.id, moves: g.moves, you: g.you, botId: g.botId, botRating: g.botRating, result: g.result, times: g.times, ...(g.speed && { opponent: g.name || g.botId }) });

export function useOpenReview(): (g: PastGame) => void {
  const navigate = useNavigate();
  return (g) => {
    setLastGame(toFinished(g));
    navigate('/play/review?game='+encodeURIComponent(instanceKey(g.id)));
  };
}

export const star = (g: PastGame): void => {
  if (typeof g.id === 'number') void db.games.update(g.id, { fav: !g.fav });
  else void db.notes.put({ key: g.id, fav: !g.fav });
};

export const nameOf = (g: Pick<PastGame, 'botId' | 'name' | 'speed'>, t: TFunction): string =>
  !g.speed ? t(`bot.${g.botId}`, { defaultValue: g.botId }) : g.botId === 'deleted' ? t('hist.deleted') : g.name || `@${g.botId}`;

export const tcOf = (g: Pick<PastGame, 'tc' | 'speed'>, t: TFunction): string =>
  g.speed === 'daily' ? t('ratings.m.daily') : g.tc === 'none' ? t('bs.noClock') : g.tc;

/** How it ended. Bot games saved before this was stored: read from the last position, when that shows it. */
export function endOf(g: Pick<PastGame, 'moves' | 'reason'>): Reason | null {
  if (g.reason) return g.reason;
  const c = new Chess();
  for (const u of g.moves) if (!playUci(c, u)) return null;
  return c.isCheckmate() ? 'checkmate' : c.isStalemate() ? 'stalemate' : c.isInsufficientMaterial() ? 'insufficient' : c.isThreefoldRepetition() ? 'repetition' : c.isDrawByFiftyMoves() ? 'fifty' : null;
}

/** The family is enough: "Sicilian Defense", not every variation of it. */
export const openingOf = (data: OpeningsData, moves: string[]): string | null => nameAt(data, moves.slice(0, 40))?.split(':')[0] ?? null;
