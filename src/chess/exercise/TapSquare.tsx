import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { orientationFor } from '../moves';
import { Ico } from '../../ui/Ico';
import { Board, type HighlightKind } from '../Board';
import { checkTapSquare, type TapVerdict } from './checkAnswer';
import type { ExerciseProps } from './shared';
import type { Square, TapSquareExercise } from './types';

export function TapSquare({ exercise: ex, status, shake, onRight, onWrong }: ExerciseProps<TapSquareExercise>) {
  const orientation = orientationFor(ex.fen);
  const { t } = useTranslation();
  const [tapped, setTapped] = useState<Set<Square>>(new Set());
  const [verdict, setVerdict] = useState<TapVerdict | null>(null);
  const active = status === 'active';

  function toggle(sq: Square) {
    if (!active || sq === ex.fromSquare) return;
    setVerdict(null);
    setTapped((prev) => {
      const next = new Set(prev);
      if (next.has(sq)) next.delete(sq);
      else next.add(sq);
      return next;
    });
  }

  function check() {
    const v = checkTapSquare(ex, tapped);
    setVerdict(v);
    if (v.correct) onRight();
    else onWrong();
  }

  const highlights: Record<Square, HighlightKind[]> = {};
  const add = (sq: Square, k: HighlightKind) => (highlights[sq] = [...(highlights[sq] ?? []), k]);
  if (ex.fromSquare) add(ex.fromSquare, 'selected');
  if (status !== 'active') {
    for (const sq of ex.targets) add(sq, 'right');
  } else if (verdict) {
    verdict.right.forEach((s) => add(s, 'right'));
    verdict.missing.forEach((s) => add(s, 'missing'));
    verdict.extra.forEach((s) => add(s, 'wrong'));
  } else {
    tapped.forEach((s) => add(s, 'pick'));
  }

  return (
    <div className="stack">
      <Board orientation={orientation} fen={ex.fen} onTapSquare={toggle} highlights={highlights} interactive={active} shake={shake} />
      {active && verdict && !verdict.correct && <p className="muted small">{t('screen.lesson.tapLegend')}</p>}
      {active && (
        <>
          <p className="muted small" aria-live="polite">{t('screen.lesson.selectedCount', { count: tapped.size })}</p>
          <button type="button" className="btn btn-ico" disabled={tapped.size === 0} onClick={check}><Ico name="check" /><span>{t('screen.lesson.check')}</span></button>
        </>
      )}
    </div>
  );
}
