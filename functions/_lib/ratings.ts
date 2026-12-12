// Reading and saving Glicko-2 ratings in D1. Shared by the site (shows them) and the live-game Worker (changes them).
import { ratingsHeader, type Rating, START } from '../../src/live/glicko';
import type { D1Like } from './auth';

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
