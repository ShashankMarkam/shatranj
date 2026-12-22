/** What the app knows about the player, used to decide which stamps are earned. */
export interface StampSnapshot {
  lessons: number; // distinct lessons completed
  perfectLessons: number;
  units: number; // units finished or tested out
  bestStreak: number;
  xp: number;
  ratingImported: boolean;
  puzzles: number; // solved first time, all days together
  puzzleRun: number; // most puzzles right in a row
  puzzleRating: number; // highest puzzle rating reached
  storm: number; // best Storm score
  games: number; // finished bot games
  wins: number;
  draws: number;
  bestBotBeaten: number; // rating
  fastestWin: number; // in full moves; 0 = none
  longestGame: number; // in full moves
  queenWins: number; // wins in which one of your pawns became a queen
  ratedGames: number; // rated online games
  reviews: number; // review cards answered
  openingLines: number; // lines known well
  endgames: number; // drills won
}

export const STAMP_SETS = ['learn', 'streak', 'puzzle', 'game', 'app'] as const;
export type StampSet = (typeof STAMP_SETS)[number];

export interface StampDef {
  id: string;
  set: StampSet;
  /** Earned automatically from the snapshot. Undefined: earned by an event (switching language, opening a review). */
  earned?: (s: StampSnapshot) => boolean;
}

export const STAMPS: StampDef[] = [
  { id: 'first-lesson', set: 'learn', earned: (s) => s.lessons >= 1 },
  { id: 'perfect-lesson', set: 'learn', earned: (s) => s.perfectLessons >= 1 },
  { id: 'lessons-3', set: 'learn', earned: (s) => s.lessons >= 3 },
  { id: 'unit-done', set: 'learn', earned: (s) => s.units >= 1 },
  { id: 'lessons-10', set: 'learn', earned: (s) => s.lessons >= 10 },
  { id: 'lessons-50', set: 'learn', earned: (s) => s.lessons >= 50 },
  { id: 'lessons-130', set: 'learn', earned: (s) => s.lessons >= 130 },
  { id: 'streak-3', set: 'streak', earned: (s) => s.bestStreak >= 3 },
  { id: 'streak-7', set: 'streak', earned: (s) => s.bestStreak >= 7 },
  { id: 'streak-30', set: 'streak', earned: (s) => s.bestStreak >= 30 },
  { id: 'streak-100', set: 'streak', earned: (s) => s.bestStreak >= 100 },
  { id: 'xp-100', set: 'streak', earned: (s) => s.xp >= 100 },
  { id: 'xp-500', set: 'streak', earned: (s) => s.xp >= 500 },
  { id: 'xp-2500', set: 'streak', earned: (s) => s.xp >= 2500 },
  { id: 'first-puzzle', set: 'puzzle', earned: (s) => s.puzzles >= 1 },
  { id: 'puzzles-50', set: 'puzzle', earned: (s) => s.puzzles >= 50 },
  { id: 'puzzles-500', set: 'puzzle', earned: (s) => s.puzzles >= 500 },
  { id: 'run-10', set: 'puzzle', earned: (s) => s.puzzleRun >= 10 },
  { id: 'puzzle-1500', set: 'puzzle', earned: (s) => s.puzzleRating >= 1500 },
  { id: 'storm-20', set: 'puzzle', earned: (s) => s.storm >= 20 },
  { id: 'reviews-50', set: 'puzzle', earned: (s) => s.reviews >= 50 },
  { id: 'openings-5', set: 'puzzle', earned: (s) => s.openingLines >= 5 },
  { id: 'endgames-5', set: 'puzzle', earned: (s) => s.endgames >= 5 },
  { id: 'first-game', set: 'game', earned: (s) => s.games >= 1 },
  { id: 'first-win', set: 'game', earned: (s) => s.wins >= 1 },
  { id: 'first-review', set: 'game' },
  { id: 'draw', set: 'game', earned: (s) => s.draws >= 1 },
  { id: 'pawn-queen', set: 'game', earned: (s) => s.queenWins >= 1 },
  { id: 'win-20', set: 'game', earned: (s) => s.fastestWin > 0 && s.fastestWin <= 20 },
  { id: 'long-road', set: 'game', earned: (s) => s.longestGame >= 60 },
  { id: 'beat-1400', set: 'game', earned: (s) => s.bestBotBeaten >= 1400 },
  { id: 'first-rated', set: 'game', earned: (s) => s.ratedGames >= 1 },
  { id: 'rating-imported', set: 'app', earned: (s) => s.ratingImported },
  { id: 'dark-mode', set: 'app' },
  { id: 'hindi', set: 'app' },
];

export const STAMP_IDS = STAMPS.map((s) => s.id);
