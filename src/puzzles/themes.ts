/** Puzzle themes shown on the Train screen, grouped by category. Ids are Lichess theme tags. */
export type ThemeCategory = 'tactics' | 'mates' | 'endgames' | 'phases' | 'length';

export const THEME_CATEGORIES: { id: ThemeCategory; themes: string[] }[] = [
  {
    id: 'tactics',
    themes: [
      'fork', 'pin', 'skewer', 'discoveredAttack', 'discoveredCheck', 'doubleCheck', 'deflection', 'attraction',
      'clearance', 'interference', 'intermezzo', 'xRayAttack', 'zugzwang', 'quietMove', 'sacrifice', 'defensiveMove',
      'capturingDefender', 'hangingPiece', 'trappedPiece', 'exposedKing', 'advancedPawn', 'promotion', 'collinearMove',
      'enPassant', 'attackingF2F7',
    ],
  },
  {
    id: 'mates',
    themes: [
      'mate', 'mateIn1', 'mateIn2', 'mateIn3', 'mateIn4', 'mateIn5', 'backRankMate', 'arabianMate', 'cornerMate',
      'epauletteMate', 'hookMate', 'killBoxMate', 'morphysMate', 'operaMate', 'pillsburysMate', 'swallowstailMate',
    ],
  },
  { id: 'endgames', themes: ['endgame', 'pawnEndgame', 'rookEndgame', 'bishopEndgame', 'knightEndgame', 'queenEndgame', 'queenRookEndgame'] },
  { id: 'phases', themes: ['opening', 'middlegame', 'kingsideAttack', 'queensideAttack', 'advantage', 'crushing'] },
  { id: 'length', themes: ['oneMove', 'short', 'long', 'veryLong'] },
];

export const ALL_THEME_IDS = THEME_CATEGORIES.flatMap((c) => c.themes);

import type { IconName } from '../app/Icon';

/** Hand-drawn icon for each puzzle theme. */
export const THEME_ICON: Record<string, IconName> = {
  fork: 'fork', pin: 'pin', skewer: 'skewer', discoveredAttack: 'eye', discoveredCheck: 'eye', doubleCheck: 'eye',
  xRayAttack: 'eye', exposedKing: 'crown', deflection: 'clear', attraction: 'magnet', clearance: 'clear',
  interference: 'link', intermezzo: 'clock', zugzwang: 'hourglass', quietMove: 'chand', sacrifice: 'blast',
  defensiveMove: 'shield', capturingDefender: 'talwar', hangingPiece: 'goti', trappedPiece: 'cage',
  advancedPawn: 'pawn', promotion: 'up', collinearMove: 'patang', enPassant: 'pawn', attackingF2F7: 'talwar',
  mate: 'crown', mateIn1: 'crown', mateIn2: 'crown', mateIn3: 'crown', mateIn4: 'crown', mateIn5: 'crown',
  backRankMate: 'rook', arabianMate: 'ghoda', cornerMate: 'board', killBoxMate: 'cage', epauletteMate: 'crown',
  hookMate: 'crown', morphysMate: 'crown', operaMate: 'crown', pillsburysMate: 'crown', swallowstailMate: 'crown',
  endgame: 'chand', pawnEndgame: 'pawn', rookEndgame: 'rook', bishopEndgame: 'bishop', knightEndgame: 'ghoda',
  queenEndgame: 'crown', queenRookEndgame: 'rook',
  opening: 'kitaab', middlegame: 'board', kingsideAttack: 'talwar', queensideAttack: 'talwar', advantage: 'surya', crushing: 'blast',
  oneMove: 'tick', short: 'clock', long: 'clock', veryLong: 'clock',
};

export const CATEGORY_ICON: Record<ThemeCategory, IconName> = {
  tactics: 'fork', mates: 'crown', endgames: 'chand', phases: 'board', length: 'clock',
};
export const CATEGORY_WASH: Record<ThemeCategory, string> = {
  tactics: '#C7D8EC', mates: '#EDA9B9', endgames: '#9DB596', phases: '#F2B04C', length: '#C7D8EC',
};

/** Icon for a puzzle level (1-10): grows from pawn to sun, like climbing ranks. */
export const LEVEL_ICON: IconName[] = ['pawn', 'ghoda', 'ghoda', 'bishop', 'bishop', 'rook', 'rook', 'crown', 'crown', 'surya'];
