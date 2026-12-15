import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../progress/db';
import { updateSettings } from '../progress/settings';
import { mapRatingToLevel } from './mapRatingToLevel';
import type { LevelId } from '../chess/exercise/types';

/** The rating the player says they have. Where guided learning, Train and Today start from. */
export const DEFAULT_SELF = 400;
export type SelfSite = 'chesscom' | 'lichess' | 'fide' | 'other';
export const SELF_SITES: readonly SelfSite[] = ['chesscom', 'lichess', 'fide', 'other'];
export const SELF_MIN = 100;
export const SELF_MAX = 3000;

/** shortcut: FIDE and "other" ratings use the Chess.com bands, which is only a rough match; refine when we have data. */
export function levelForSelf(rating: number, site: SelfSite): LevelId {
  return mapRatingToLevel(site === 'lichess' ? 'lichess' : 'chesscom', rating);
}

/** A rating to show for a level when the player only took the check: the bottom of that level's band. */
export const ratingOfLevel = (level: number): number => [300, 400, 600, 800, 1000, 1200, 1400, 1600, 1800, 2000][level - 1] ?? DEFAULT_SELF;

export const clampSelf = (n: number) => Math.min(SELF_MAX, Math.max(SELF_MIN, Math.round(n)));

/** Save the self-set rating and move the guided start to its level. */
export async function setSelfRating(rating: number, site: SelfSite): Promise<void> {
  const r = clampSelf(rating);
  await updateSettings({ selfRating: r, selfSite: site, startLevel: levelForSelf(r, site), onboarded: true });
}

export interface SelfRating { rating: number; site: SelfSite; level: number; set: boolean }

/** The self-set rating (400 until the player sets it), its source and the level it maps to. */
export function useSelfRating(): SelfRating {
  const s = useLiveQuery(async () => (await db.settings.get('main')) ?? null, []);
  const rating = s?.selfRating ?? DEFAULT_SELF;
  const site = s?.selfSite ?? 'chesscom';
  return { rating, site, level: s?.startLevel ?? levelForSelf(rating, site), set: s?.selfRating != null };
}
