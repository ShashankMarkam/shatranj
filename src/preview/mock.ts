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
export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
