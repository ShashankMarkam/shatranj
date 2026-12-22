import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { orientationFor } from '../moves';
import { Ico } from '../../ui/Ico';
import { Board, type HighlightKind } from '../Board';
import { fenAfter, parseUci, sanOf } from '../moves';
import { checkWhichIsBetter } from './checkAnswer';
import type { ExerciseProps } from './shared';
import type { Square, WhichIsBetterExercise } from './types';

export function WhichIsBetter({ exercise: ex, status, shake, onRight, onWrong }: ExerciseProps<WhichIsBetterExercise>) {
  const orientation = orientationFor(ex.fen);
  const { t } = useTranslation();
  const [chosen, setChosen] = useState<number | null>(null);
  const [wrongPick, setWrongPick] = useState<number | null>(null);
  const done = status !== 'active';
  const shownIndex = done ? ex.correctIndex : chosen;

  const fen = shownIndex === null ? ex.fen : (fenAfter(ex.fen, ex.options[shownIndex].move) ?? ex.fen);
  const highlights: Record<Square, HighlightKind[]> = {};
  if (shownIndex !== null) {
    const { from, to } = parseUci(ex.options[shownIndex].move);
    highlights[from] = ['last'];
    highlights[to] = [done ? 'right' : 'last'];
  }
  const arrows =
    shownIndex === null
      ? ex.options.map((o, i) => ({ ...parseUci(o.move), tone: i === 0 ? ('brand' as const) : ('muted' as const) }))
      : [];

  function check() {
    if (chosen === null) return;
    if (checkWhichIsBetter(ex, chosen)) onRight();
    else {
      setWrongPick(chosen);
      onWrong();
    }
  }

  return (
    <div className="stack">
      <Board orientation={orientation} fen={fen} highlights={highlights} arrows={arrows} interactive={false} shake={shake} />
      <div className="options" role="radiogroup">
        {ex.options.map((o, i) => {
          const isRight = done && i === ex.correctIndex;
          const isWrong = (done && i !== ex.correctIndex) || (!done && wrongPick === i && chosen === i);
          return (
            <button
              key={o.move}
              type="button"
              role="radio"
              aria-checked={chosen === i}
              disabled={done}
              className={`option${chosen === i ? ' selected' : ''}${isRight ? ' right' : ''}${isWrong ? ' wrong' : ''}`}
              onClick={() => {
                setChosen(i);
                setWrongPick(null);
              }}
            >
              <span className="option-label">{t('screen.lesson.option', { n: i + 1 })}</span>
              <span className="option-move">
                {isRight && <span aria-hidden="true">✓ </span>}
                {isWrong && done && <span aria-hidden="true">✗ </span>}
                {sanOf(ex.fen, o.move).replace(/[+#]/g, "")}
              </span>
              {done && <span className="option-reason">{t(o.reasonKey)}</span>}
            </button>
          );
        })}
      </div>
      {!done && (
        <button type="button" className="btn btn-ico" disabled={chosen === null} onClick={check}><Ico name="check" /><span>{t('screen.lesson.check')}</span></button>
      )}
    </div>
  );
}
