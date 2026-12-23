/** Puzzle themes Sheru can explain in a sentence (`idea.<theme>`), the most telling first. */
const TOLD = ['backRankMate', 'mateIn1', 'doubleCheck', 'discoveredCheck', 'fork', 'skewer', 'pin', 'zugzwang', 'intermezzo', 'interference', 'xRayAttack', 'capturingDefender', 'deflection', 'attraction', 'clearance',
  'discoveredAttack', 'trappedPiece', 'enPassant', 'mateIn2', 'mateIn3', 'hangingPiece', 'promotion', 'quietMove', 'defensiveMove', 'sacrifice', 'advancedPawn', 'exposedKing'];

/** The i18n key of what made a puzzle work, or null when its themes only say what kind of position it is. */
export function ideaOf(themes: string[]): string | null {
  const has = new Set(themes.map((x) => (/^mateIn[45]$/.test(x) ? 'mateIn3' : x)));
  const theme = TOLD.find((x) => has.has(x));
  return theme ? `idea.${theme}` : null;
}
