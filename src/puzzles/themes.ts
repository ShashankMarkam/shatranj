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
export const CATEGORY_WASH: Record<ThemeCategory, string> = {
  tactics: '#C7D8EC', mates: '#EDA9B9', endgames: '#9DB596', phases: '#F2B04C', length: '#C7D8EC',
};

/** Icon for a puzzle level (1-10): grows from pawn to sun, like climbing ranks. */
export const LEVEL_ICON: IconName[] = ['pawn', 'ghoda', 'ghoda', 'bishop', 'bishop', 'rook', 'rook', 'crown', 'crown', 'surya'];
