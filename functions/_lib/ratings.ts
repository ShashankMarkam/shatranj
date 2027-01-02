// Reading and saving Glicko-2 ratings in D1. Shared by the site (shows them) and the live-game Worker (changes them).
import { ratingsHeader, type Rating, START } from '../../src/live/glicko';
import { subjectHash, type D1Like } from './auth';

export interface RatingRow {
  speed: string;
  rating: number;
  rd: number;
  vol: number;
  games: number;
}

export const ratingRows = async (db: D1Like, sub: string): Promise<RatingRow[]> =>
  (await db.prepare('SELECT speed, rating, rd, vol, games FROM ratings WHERE sub = ?').bind(sub).all<RatingRow>()).results;

/** The header the site hands the game server, so a seat shows the rating from the moment you sit down. */
export const ratingHeaderFor = async (db: D1Like, sub: string): Promise<string> => ratingsHeader(await ratingRows(db, sub));

export async function loadRating(db: D1Like, sub: string, speed: string): Promise<Rating> {
  const r = await db.prepare('SELECT rating, rd, vol FROM ratings WHERE sub = ? AND speed = ?').bind(sub, speed).first<Rating>();
  return r ?? START;
}

export const saveRating = (db: D1Like, sub: string, speed: string, r: Rating, now: number) =>
  db
    .prepare(
      'INSERT INTO ratings (sub, speed, rating, rd, vol, games, updated_at) VALUES (?, ?, ?, ?, ?, 1, ?) ' +
        'ON CONFLICT(sub, speed) DO UPDATE SET rating = excluded.rating, rd = excluded.rd, vol = excluded.vol, games = games + 1, updated_at = excluded.updated_at',
    )
    .bind(sub, speed, r.rating, r.rd, r.vol, now)
    .run();

import { rateGame } from '../../src/live/glicko';
import type { RatingChange, Result } from '../../src/live/game';
interface Settlement { change: RatingChange; wrd: number; brd: number }
interface LedgerRow { change_json: string; wrd: number; brd: number }
const unpack = (row: LedgerRow): Settlement => ({ change: JSON.parse(row.change_json) as RatingChange, wrd: row.wrd, brd: row.brd });
/** Idempotent and optimistic: a single SQL insert invokes an atomic trigger for both players.
 * If another game changed either version after our read, retry with new inputs. */
export async function settleRating(db: D1Like, game: string, white: string, black: string, speed: string, result: Result, now: number, createdAt = now): Promise<Settlement | null> {
  if (white === black) throw new Error('invalid rating pair');
  const [wh,bh] = await Promise.all([subjectHash(white),subjectHash(black)]);
  for (let i = 0; i < 8; i++) {
    const existing = await db.prepare('SELECT change_json,wrd,brd FROM rating_settlements WHERE game_id=?').bind(game).first<LedgerRow>();
    if (existing) return unpack(existing);
    const rows = (await db.prepare('SELECT sub FROM players WHERE sub IN (?,?)').bind(white,black).all<{ sub: string }>()).results;
    if (rows.length !== 2) return null;
    const read = async (sub: string) => await db.prepare('SELECT rating,rd,vol,games FROM ratings WHERE sub=? AND speed=?').bind(sub,speed).first<Rating & {games:number}>();
    const [w0,b0] = await Promise.all([read(white),read(black)]);
    const w = w0 ?? START, b = b0 ?? START;
    const next = rateGame(result,w,b);
    const change = {w:{from:Math.round(w.rating),to:Math.round(next.w.rating)},b:{from:Math.round(b.rating),to:Math.round(next.b.rating)}};
    const row = await db.prepare(
      'INSERT INTO rating_settlements (game_id,white_sub,black_sub,speed,wr,wrd,wvol,br,brd,bvol,change_json,settled_at) ' +
      'SELECT ?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12 WHERE (SELECT COUNT(*) FROM players WHERE sub IN (?2,?3))=2 ' +
      'AND COALESCE((SELECT games FROM ratings WHERE sub=?2 AND speed=?4),0)=?13 ' +
      'AND COALESCE((SELECT games FROM ratings WHERE sub=?3 AND speed=?4),0)=?14 ' +
      'AND NOT EXISTS (SELECT 1 FROM account_revocations WHERE subject_hash IN (?15,?16) AND (pending=1 OR revoked_at>=?17)) ' +
      'ON CONFLICT(game_id) DO NOTHING RETURNING change_json,wrd,brd'
    ).bind(game,white,black,speed,next.w.rating,next.w.rd,next.w.vol,next.b.rating,next.b.rd,next.b.vol,JSON.stringify(change),now,w0?.games ?? 0,b0?.games ?? 0, wh,bh,createdAt).first<LedgerRow>();
    if (row) return unpack(row);
    if(await db.prepare("SELECT 1 FROM account_revocations WHERE subject_hash IN (?,?) AND (pending=1 OR revoked_at>=?)").bind(wh,bh,createdAt).first())return null;
  }
  throw new Error('rating settlement contention; retry later');
}
