import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { Board, type HighlightKind } from '../chess/Board';
import type { Exercise } from '../chess/exercise/types';
import { Explained } from '../ui/Explained';
import { Sheru } from '../ui/Sheru';
import { useFitBoard } from '../ui/useFitBoard';

/** "Watch": before a lesson's first exercise, Sheru says the idea over the position, so you learn why before you are tested. */
export function LessonWatch({ ex, titleKey, onStart }: { ex: Exercise; titleKey: string; onStart: () => void }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const root = useRef<HTMLDivElement>(null);
  useFitBoard(root);
  const idea = t(ex.hintKey ?? ex.promptKey);
  const highlights: Record<string, HighlightKind[]> = ex.type === 'tapSquare' && ex.fromSquare ? { [ex.fromSquare]: ['selected'] } : {};
  return (
    <div className="lesson split" ref={root}>
      <header className="lesson-top">
        <button type="button" className="icon-btn" aria-label={t('screen.lesson.close')} onClick={() => navigate('/learn')}>✕</button>
      </header>
      <div className="intro-say">
        <Sheru pose="thoughtful" size={72} />
        <div className="bubble">
          <p className="eyebrow">{t('watch.label')}</p>
          <h1 className="intro-title">{t(titleKey)}</h1>
          <p><Explained text={idea} /></p>
        </div>
      </div>
      <Board fen={ex.fen} free interactive={false} highlights={highlights} />
      <div className="lesson-foot">
        <button type="button" className="btn" autoFocus onClick={onStart}>{t('watch.start')}</button>
      </div>
    </div>
  );
}
