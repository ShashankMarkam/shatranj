import { Icon } from '../app/Icon';
import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { Board } from '../chess/Board';
import { INTROS } from '../content/intros';
import { useFitBoard } from '../ui/useFitBoard';
import { Ico } from '../ui/Ico';
import { Explained } from '../ui/Explained';
import { SHERU_IMG } from '../ui/Stage';
import { SheruFace, Spoken } from '../voice/Spoken';

/** Sheru shows the idea of a unit before its first lesson: a short speech over one picture. */
export function LessonIntro({ unit, onStart }: { unit: string; onStart: () => void }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const root = useRef<HTMLDivElement>(null);
  useFitBoard(root);
  const intro = INTROS[unit];
  return (
    <div className="lesson split" ref={root}>
      <header className="lesson-top">
        <button type="button" className="icon-btn" aria-label={t('screen.lesson.close')} onClick={() => navigate('/learn')}>
          <Icon name="close" size={20} />
        </button>
      </header>
      <div className="intro-say">
        <SheruFace><img className="sheru-av" src={SHERU_IMG} alt="" width="52" height="52" /></SheruFace>
        <Spoken className="bubble">
          <p className="eyebrow">{t('intro.label')}</p>
          <h1 className="intro-title">{t(`unit.${unit}.title`)}</h1>
          {Array.from({ length: intro.lines }, (_, i) => <p key={i}><Explained text={t(`intro.${unit}.${i + 1}`)} /></p>)}
        </Spoken>
      </div>
      <Board fen={intro.fen} free interactive={false} arrows={intro.arrows} highlights={intro.highlights} />
      <div className="lesson-foot">
        <button type="button" className="btn btn-ico" autoFocus onClick={onStart}><Ico name="next" /><span>{t('intro.start')}</span></button>
      </div>
    </div>
  );
}
