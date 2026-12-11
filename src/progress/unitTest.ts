import type { Exercise, PuzzleExercise } from '../chess/exercise/types';

export const TEST_SIZE = 10;
export const PASS_FRACTION = 0.8;

/** Pass mark: 8 of 10; for a shorter test (fewer questions available) the same 80%, rounded up. */
export function passMark(total: number): number {
  return Math.ceil(total * PASS_FRACTION - 1e-9);
}

/** Only first-try answers count; a hint, a retry or a revealed answer is a miss. */
export function scoreTest(firstTry: boolean[]): { score: number; total: number; passed: boolean } {
  const score = firstTry.filter(Boolean).length;
  const total = firstTry.length;
  return { score, total, passed: total > 0 && score >= passMark(total) };
}

export interface TestPuzzle {
  id: string;
  fen: string;
  solution: string[];
}

export function puzzleToExercise(p: TestPuzzle): PuzzleExercise {
  return { id: p.id, type: 'puzzle', fen: p.fen, line: p.solution, acceptAltMates: true, promptKey: 'puzzle.whiteToMove', explainKey: 'puzzle.shown' };
}

function shuffled<T>(items: readonly T[], rand: () => number): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Up to 10 questions: the unit's own lesson exercises first, topped up with puzzles from `pool`
 *  (the caller passes the unit's practice themes first, then the level's). `rand` is injected for tests. */
export function buildUnitTest(lessonExercises: readonly Exercise[], pool: readonly TestPuzzle[], rand: () => number = Math.random): Exercise[] {
  const fromLessons = shuffled(lessonExercises, rand).slice(0, TEST_SIZE);
  const need = TEST_SIZE - fromLessons.length;
  const seen = new Set(fromLessons.map((e) => e.id));
  const puzzles = shuffled(pool, rand).filter((p) => !seen.has(p.id)).slice(0, Math.max(0, need)).map(puzzleToExercise);
  return [...fromLessons, ...puzzles];
}
