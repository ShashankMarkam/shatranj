import type { Exercise } from './types';

/** active: player is answering; solved: answered right; revealed: answer shown after 2 wrong tries. */
export type ExerciseStatus = 'active' | 'solved' | 'revealed';

export interface ExerciseProps<E extends Exercise> {
  exercise: E;
  status: ExerciseStatus;
  /** Bumped by the lesson player to shake the board on a wrong try. */
  shake: number;
  onRight: () => void;
  onWrong: () => void;
  onIllegal: () => void;
}
