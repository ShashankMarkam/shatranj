import { MakeMove } from './MakeMove';
import { Puzzle } from './Puzzle';
import { TapSquare } from './TapSquare';
import { WhichIsBetter } from './WhichIsBetter';
import type { ExerciseProps } from './shared';
import type { Exercise } from './types';

export function ExerciseView(props: ExerciseProps<Exercise>) {
  const ex = props.exercise;
  switch (ex.type) {
    case 'tapSquare':
      return <TapSquare {...props} exercise={ex} />;
    case 'makeMove':
      return <MakeMove {...props} exercise={ex} />;
    case 'puzzle':
      return <Puzzle {...props} exercise={ex} />;
    case 'whichIsBetter':
      return <WhichIsBetter {...props} exercise={ex} />;
  }
}
