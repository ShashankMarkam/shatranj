import { useRef, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { Icon } from '../app/Icon';
import { Board, type Arrow, type HighlightKind } from '../chess/Board';
import { Bubble } from '../ui/Stage';
import { Explained } from '../ui/Explained';
import { useFitBoard } from '../ui/useFitBoard';

export interface CardBoard { fen: string; arrows?: Arrow[]; highlights?: Record<string, HighlightKind[]>; orientation?: 'white' | 'black' }

/** One idea before you try it: the board on top, then a title, one or two short sentences from Sheru, and the button. */
export function LessonCard({ title, text, board, done, total, children }: { title: string; text: string; board: CardBoard; done: number; total: number; children: ReactNode }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const root = useRef<HTMLDivElement>(null);
  useFitBoard(root);
  return (
    <div className="lesson split" ref={root}>
      <header className="lesson-top">
        <button type="button" className="icon-btn" aria-label={t('screen.lesson.close')} onClick={() => navigate('/learn')}><Icon name="close" size={20} /></button>
        <div className="progress" role="progressbar" aria-label={t('screen.lesson.progress', { done, total })} aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}><div className="progress-fill" style={{ width: `${(done / total) * 100}%` }} /></div>
        <span className="num small muted" aria-hidden="true">{done}/{total}</span>
      </header>
      <Board {...board} free interactive={false} />
      <h1 className="lc-title">{title}</h1>
      <div className="prompt ask"><Bubble live><p className="said"><Explained text={text} /></p></Bubble></div>
      <div className="lesson-foot">{children}</div>
    </div>
  );
}
