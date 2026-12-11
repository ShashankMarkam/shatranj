export type Uci = string; // "e2e4", "e7e8q"
export type Square = string; // "a1".."h8"

export type LevelId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export interface Level {
  id: LevelId;
  nameKey: string;
  goalKey: string;
  chesscomRapid: [number, number | null]; // inclusive band, null = no upper bound
  lichessRapid: [number, number | null];
  puzzleBand: [number, number];
  placementThemes: string[];
  units: Unit[]; // empty for levels 4–10 in v1
}

export interface Unit {
  id: string; // "L1-U05"
  level: LevelId;
  order: number;
  titleKey: string;
  lessonIds: string[];
  practiceThemes: string[];
}

export type Exercise = TapSquareExercise | MakeMoveExercise | PuzzleExercise | WhichIsBetterExercise;

interface ExerciseBase {
  id: string;
  fen: string; // side to move = the player
  promptKey: string;
  hintKey?: string;
  explainKey: string;
}

export interface TapSquareExercise extends ExerciseBase {
  type: 'tapSquare';
  kind: 'legalMoves' | 'custom';
  fromSquare?: Square;
  targets: Square[];
}

export interface MakeMoveExercise extends ExerciseBase {
  type: 'makeMove';
  goal: 'specific' | 'mateInOne' | 'capture';
  correct: Uci[];
}

export interface PuzzleExercise extends ExerciseBase {
  type: 'puzzle';
  line: Uci[]; // player, reply, player, … ends on a player move
  acceptAltMates?: boolean;
}

export interface WhichIsBetterExercise extends ExerciseBase {
  type: 'whichIsBetter';
  options: { move: Uci; reasonKey: string }[]; // exactly 2
  correctIndex: 0 | 1;
}

export interface Lesson {
  id: string;
  level: LevelId;
  unitId: string;
  order: number;
  titleKey: string;
  exercises: Exercise[];
}
