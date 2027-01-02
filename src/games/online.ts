import { Chess } from 'chess.js';
import { db, type OnlineRow } from '../progress/db';
import { speedOf, type Color, type Reason } from '../live/game';
import type { GameRow } from '../progress/db';

/** One finished game as GET /api/games?past= sends it. */
export interface Sent {
  id: string; you: Color; opponent: string; name: string; base: number; inc: number; result: string; reason: string; pgn: string; at: number; rated: boolean;
  mine: { from: number; to: number } | null; theirs: { from: number; to: number } | null;
}

export function rowOf(g: Sent): OnlineRow {
  const c = new Chess();
  try { c.loadPgn(g.pgn); } catch { /* an unreadable record still counts as a game */ }
  return {
    id: g.id, at: new Date(g.at).toISOString(), you: g.you, botId: g.opponent, name: g.name, botRating: g.theirs?.from ?? 0,
    moves: c.history({ verbose: true }).map((m) => m.from + m.to + (m.promotion ?? '')),
    result: g.result as GameRow['result'], reason: g.reason as Reason, tc: `${g.base / 60}+${g.inc}`, speed: speedOf(g), rated: g.rated,
    ...(g.mine && { from: g.mine.from, to: g.mine.to }),
  };
}

const CURSOR = 'online-cursor';
/** Set once every page has arrived, so a half-filled copy is never shown. */
export const COMPLETE = 'online-complete';
let run = 0; // goes up when the copy is cleared, so a fetch still under way cannot put the old account's games back
let busy: Promise<void> | null = null;

/** Bring this device's copy of your online games up to date. Only new games are fetched. Never throws: offline keeps what is here. */
export function syncOnline(): Promise<void> {
  const mine = run;
  busy ??= (async () => {
    try {
      let cursor = ((await db.meta.get(CURSOR))?.value as string | undefined) ?? '';
      for (let more = true; more;) {
        const res = await fetch(`/api/games?past=${encodeURIComponent(cursor)}`);
        if (!res.ok) return;
        const d = (await res.json()) as { games: Sent[]; cursor: string; more: boolean; gone: string[] };
        if (mine !== run || !Array.isArray(d.games)) return;
        await db.transaction('rw', db.online, db.meta, async () => {
          if (mine !== run) return; // signed out while waiting for the database
          await db.online.bulkPut(d.games.map(rowOf));
          await db.online.where('id').anyOf(d.gone).modify({ botId: 'deleted', name: '' });
          await db.meta.put({ key: CURSOR, value: d.cursor });
          if (!d.more) await db.meta.put({ key: COMPLETE, value: '1' });
        });
        ({ cursor, more } = d);
      }
    } catch { /* offline */ } finally { if (mine === run) busy = null; }
  })();
  return busy;
}

/** Signing out, or in as someone else: the copy goes. The games themselves stay in the account. */
export async function clearOnline(): Promise<void> {
  run++;
  busy = null;
  await db.online.clear();
  await db.meta.bulkDelete([CURSOR, COMPLETE]);
}
