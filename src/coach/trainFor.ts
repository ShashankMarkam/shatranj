import type { Area } from './diagnose';

/** Where each kind of weakness is practised. */
export const TRAIN: Record<Area, string> = { loose: '/train/hangingPiece', missed: '/train/fork', opening: '/train/openings', convert: '/train/endgames', middlegame: '/imbalances', endgame: '/train/endgames', rush: '/train/clock' };
