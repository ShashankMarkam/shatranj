import type { IconName } from '../app/Icon';

/** Silman's nine things to look at in any position. Texts: `imb.<id>.name` and `imb.<id>.text`. */
export const IMBALANCES = ['pieces', 'pawns', 'space', 'material', 'files', 'squares', 'development', 'initiative', 'king'] as const;

/** A simple week. Texts: `plan.<day>.t` (what) and `plan.<day>.s` (how). */
export const STUDY_DAYS: { day: string; to: string; icon: IconName; minutes: number }[] = [
  { day: 'mon', to: '/learn', icon: 'kitaab', minutes: 15 },
  { day: 'tue', to: '/train', icon: 'board', minutes: 10 },
  { day: 'wed', to: '/train/endgames', icon: 'crown', minutes: 10 },
  { day: 'thu', to: '/train/openings/drill', icon: 'ghoda', minutes: 10 },
  { day: 'fri', to: '/play/game', icon: 'goti', minutes: 20 },
  { day: 'sat', to: '/train/missed', icon: 'eye', minutes: 15 },
  { day: 'sun', to: '/learn', icon: 'chai', minutes: 5 },
];
