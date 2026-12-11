// Placeholder data for screens whose features are not built yet. Each screen that uses this shows a
// "Preview" tag. When a feature becomes real, replace its import from here with the real source.
export const MOCK = {
  name: 'Aarav',
  streak: 23,
  bestStreak: 31,
  xp: 1840,
  lessonsDone: 52,
  accuracy: 78,
  /** Mon..Sun: 1 done, 0 not yet; index 4 (Fri) is today. */
  week: [1, 1, 1, 1, 0, 0, 0],
  todayIndex: 4,
  level: 3,
  currentUnit: 'L3-U01',
  /** Units finished in levels 1–3, in order. */
  doneUnits: [] as string[],
  rankIndex: 1, // Pyada, Ghoda, Haathi, Oont, Wazir, Raja
  rankProgress: 46,
  plan: [
    { id: 'warm', min: 3, done: true },
    { id: 'skill', min: 4, done: false },
    { id: 'apply', min: 5, done: false },
    { id: 'game', min: 10, done: false },
  ],
  bots: [
    { id: 'meera', rating: 800 },
    { id: 'rohan', rating: 1100 },
    { id: 'dev', rating: 1400 },
    { id: 'anaya', rating: 1700 },
  ],
  themes: ['fork', 'pin', 'skewer', 'mateIn1', 'mateIn2', 'hangingPiece'],
} as const;

export const RANKS = ['pyada', 'ghoda', 'haathi', 'oont', 'wazir', 'raja'] as const;
export const FORK_FEN = 'r1b2rk1/pp3ppp/2n5/3q4/3P4/2N2N2/PP3PPP/R2Q1RK1 w - - 0 14';
export const MATE_FEN = '6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1';
export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
