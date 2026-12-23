import { Icon } from '../app/Icon';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { Board, type Arrow } from '../chess/Board';
import { Ico } from '../ui/Ico';
import { useFitBoard } from '../ui/useFitBoard';
import { SHERU_IMG } from '../ui/Stage';
import { SheruFace, Spoken } from '../voice/Spoken';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

/** Lesson 0 for someone who has never played: five short cards, then on to the first lesson. Texts are `what.<step>.<line>`. */
const STEPS: { fen: string; lines: number; arrows?: Arrow[] }[] = [
  { fen: START, lines: 2 },
  { fen: START, lines: 2 },
  { fen: START, lines: 2, arrows: [{ from: 'g1', to: 'f3', tone: 'right' }, { from: 'e2', to: 'e4', tone: 'right' }] },
  { fen: 'R5k1/5ppp/8/8/8/8/8/6K1 b - - 0 1', lines: 3, arrows: [{ from: 'a8', to: 'g8', tone: 'muted' }] },
  { fen: START, lines: 2 },
];

export default function WhatIsChess() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  useFitBoard(root);
  const s = STEPS[step];
  const last = step === STEPS.length - 1;
  return (
    <div className="lesson split" ref={root}>
      <header className="lesson-top">
        <button type="button" className="icon-btn" aria-label={t('screen.lesson.close')} onClick={() => navigate('/learn')}><Icon name="close" size={20} /></button>
        <div className="progress" role="progressbar" aria-label={t('what.progress', { n: step + 1, total: STEPS.length })} aria-valuemin={0} aria-valuemax={STEPS.length} aria-valuenow={step + 1}>
          <div className="progress-fill" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
        </div>
      </header>
      <div className="intro-say">
        <SheruFace><img className="sheru-av" src={SHERU_IMG} alt="" width="52" height="52" /></SheruFace>
        <Spoken className="bubble">
          <h1 className="intro-title">{t(`what.${step + 1}.title`)}</h1>
          {Array.from({ length: s.lines }, (_, i) => <p key={i}>{t(`what.${step + 1}.${i + 1}`)}</p>)}
        </Spoken>
      </div>
      <Board fen={s.fen} free interactive={false} arrows={s.arrows} />
      <div className="lesson-foot">
        {last ? (
          <Link className="btn btn-ico" to="/lesson/L1-U01-01" autoFocus><Ico name="play" /><span>{t('what.start')}</span></Link>
        ) : (
          <button type="button" className="btn btn-ico" autoFocus onClick={() => setStep(step + 1)}><Ico name="next" /><span>{t('what.next')}</span></button>
        )}
        {step > 0 && <button type="button" className="btn secondary btn-ico" onClick={() => setStep(step - 1)}><Ico name="back" /><span>{t('what.back')}</span></button>}
      </div>
    </div>
  );
}
