import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { Board, type HighlightKind } from '../chess/Board';
import type { Exercise } from '../chess/exercise/types';
import { Explained } from '../ui/Explained';
import { useFitBoard } from '../ui/useFitBoard';

/** "Watch": before a lesson's first exercise, Sheru says the idea over the position, so you learn why before you are tested. */
export function LessonWatch({ ex, titleKey, total, onStart }: { ex: Exercise; titleKey: string; total: number; onStart: () => void }) {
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
        <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={0}><div className="progress-fill" style={{ width: '0%' }} /></div>
        <span className="num small muted">0/{total}</span>
      </header>
      <p className="eyebrow">{t('watch.label')}</p>
      <h1 className="prompt">{t(titleKey)}</h1>
      <Board fen={ex.fen} free interactive={false} highlights={highlights} />
      <p className="small" style={{ margin: 0 }}><Explained text={idea} /></p>
      <div className="lesson-foot">
        <button type="button" className="btn btn-ico" autoFocus onClick={onStart}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></svg>
          <span>{t('watch.start')}</span>
        </button>
      </div>
    </div>
  );
}
