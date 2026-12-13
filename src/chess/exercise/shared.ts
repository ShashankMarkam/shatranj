import type { Why } from '../why';
import type { Exercise } from './types';

/** active: player is answering; solved: answered right; revealed: answer shown after 2 wrong tries. */
export type ExerciseStatus = 'active' | 'solved' | 'revealed';

export interface ExerciseProps<E extends Exercise> {
  exercise: E;
  status: ExerciseStatus;
  /** Bumped by the lesson player to shake the board on a wrong try. */
  shake: number;
  onRight: () => void;
  /** `why` is a reason specific to the move just tried, when the position gives one. */
  onWrong: (why?: Why | null) => void;
  onIllegal: () => void;
}
