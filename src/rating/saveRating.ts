import { db, type RatingRow } from '../progress/db';
import { chooseRating } from './mapRatingToLevel';
import type { RatingResult } from './types';

/** Keep only what is needed (brief 10.4 item 6, rule 7): ratings, the choice, the level and the date. */
export async function saveRating(r: RatingResult): Promise<RatingRow> {
  const chosen = chooseRating(r);
  const row: RatingRow = {
    key: 'main',
    site: r.site,
    username: r.username,
    rapid: r.rapid,
    blitz: r.blitz,
    used: chosen?.used ?? null,
    mappedLevel: chosen?.level ?? 1,
    readAt: r.fetchedAt,
  };
  await db.rating.put(row);
  return row;
}
