import type { LevelId } from '../chess/exercise/types';
import type { RatingResult, Site } from './types';

// Lower bound of each level 2..10 (brief section 9 table, each site's own column).
const LOWER: Record<Site, number[]> = {
  chesscom: [400, 600, 800, 1000, 1200, 1400, 1600, 1800, 2000],
  lichess: [800, 980, 1165, 1352, 1518, 1659, 1793, 1938, 2100],
};

export function mapRatingToLevel(site: Site, rating: number): LevelId {
  let level = 1;
  for (const lower of LOWER[site]) if (rating >= lower) level++;
  return level as LevelId;
}

export interface ChosenRating {
  used: 'rapid' | 'blitz';
  rating: number;
  fromBlitz: boolean;
  level: LevelId;
}

const usable = (p?: { games: number; provisional: boolean }) => !!p && p.games >= 20 && !p.provisional;

/** Brief 10.4: rapid if settled, else blitz if it has 20+ games, else nothing usable. */
export function chooseRating(r: Pick<RatingResult, 'site' | 'rapid' | 'blitz'>): ChosenRating | null {
  if (r.rapid && usable(r.rapid)) {
    return { used: 'rapid', rating: r.rapid.rating, fromBlitz: false, level: mapRatingToLevel(r.site, r.rapid.rating) };
  }
  // The brief asks for 20+ games on blitz; it does not mention the provisional flag here.
  if (r.blitz && r.blitz.games >= 20) {
    return { used: 'blitz', rating: r.blitz.rating, fromBlitz: true, level: mapRatingToLevel(r.site, r.blitz.rating) };
  }
  return null;
}
