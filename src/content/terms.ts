/** Chess words a beginner can tap in a lesson for a plain explanation. The words and meanings live in i18n (`term.<id>.word`, `term.<id>.def`). */
export const TERMS = [
  'checkmate', 'check', 'stalemate', 'fork', 'pin', 'skewer', 'discovered', 'castling', 'promotion', 'enPassant',
  'file', 'rank', 'diagonal', 'capture', 'centre', 'material', 'development',
] as const;
export type Term = (typeof TERMS)[number];
