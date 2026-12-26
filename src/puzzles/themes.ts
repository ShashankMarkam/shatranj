/** Puzzle themes shown on the Train screen, grouped by category. Ids are Lichess theme tags. */
export type ThemeCategory = 'tactics' | 'mates' | 'endgames' | 'phases' | 'length';

// more than a phone shows at once, so these come in groups there
const TACTICS = {
  first: ['fork', 'pin', 'skewer', 'discoveredAttack', 'discoveredCheck', 'doubleCheck', 'hangingPiece', 'trappedPiece', 'capturingDefender'],
  deeper: ['deflection', 'attraction', 'clearance', 'interference', 'intermezzo', 'xRayAttack', 'zugzwang', 'quietMove', 'sacrifice'],
  kings: ['exposedKing', 'attackingF2F7', 'defensiveMove', 'advancedPawn', 'promotion', 'enPassant', 'collinearMove'],
};
const MATES = {
  count: ['mate', 'mateIn1', 'mateIn2', 'mateIn3', 'mateIn4', 'mateIn5'],
  patterns: ['backRankMate', 'arabianMate', 'cornerMate', 'epauletteMate', 'hookMate', 'killBoxMate', 'morphysMate', 'operaMate', 'pillsburysMate', 'swallowstailMate'],
};

export const THEME_CATEGORIES: { id: ThemeCategory; themes: string[]; groups?: Record<string, string[]> }[] = [
  { id: 'tactics', themes: Object.values(TACTICS).flat(), groups: TACTICS },
  { id: 'mates', themes: Object.values(MATES).flat(), groups: MATES },
  { id: 'endgames', themes: ['endgame', 'pawnEndgame', 'rookEndgame', 'bishopEndgame', 'knightEndgame', 'queenEndgame', 'queenRookEndgame'] },
  { id: 'phases', themes: ['opening', 'middlegame', 'kingsideAttack', 'queensideAttack', 'advantage', 'crushing'] },
  { id: 'length', themes: ['oneMove', 'short', 'long', 'veryLong'] },
];

export const ALL_THEME_IDS = THEME_CATEGORIES.flatMap((c) => c.themes);

import type { IconName } from '../app/Icon';

/** Hand-drawn icon for each puzzle theme. */
export const THEME_ICON: Record<string, IconName> = {
  fork: 'fork', pin: 'pin', skewer: 'skewer', discoveredAttack: 'reveal', discoveredCheck: 'revealcheck', doubleCheck: 'twochecks',
  xRayAttack: 'xray', exposedKing: 'crown', deflection: 'undo', attraction: 'magnet', clearance: 'clear',
  interference: 'link', intermezzo: 'clock', zugzwang: 'hourglass', quietMove: 'chand', sacrifice: 'blast',
  defensiveMove: 'shield', capturingDefender: 'rook', hangingPiece: 'goti', trappedPiece: 'cage',
  advancedPawn: 'pawn', promotion: 'up', collinearMove: 'patang', enPassant: 'passant', attackingF2F7: 'talwar',
  mate: 'crown', mateIn1: 'n1', mateIn2: 'n2', mateIn3: 'n3', mateIn4: 'n4', mateIn5: 'n5',
  backRankMate: 'rook', arabianMate: 'ghoda', cornerMate: 'board', killBoxMate: 'cage', epauletteMate: 'crown',
  hookMate: 'rook', morphysMate: 'bishop', operaMate: 'kitaab', pillsburysMate: 'bishop', swallowstailMate: 'crown',
  endgame: 'chand', pawnEndgame: 'pawn', rookEndgame: 'rook', bishopEndgame: 'bishop', knightEndgame: 'ghoda',
  queenEndgame: 'crown', queenRookEndgame: 'rook',
  opening: 'kitaab', middlegame: 'board', kingsideAttack: 'talwar', queensideAttack: 'crown', advantage: 'surya', crushing: 'blast',
  oneMove: 'n1', short: 'n2', long: 'n3', veryLong: 'n4',
};

export const CATEGORY_ICON: Record<ThemeCategory, IconName> = {
  tactics: 'fork', mates: 'crown', endgames: 'chand', phases: 'board', length: 'clock',
};
