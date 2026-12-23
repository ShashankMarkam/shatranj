import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Ico } from '../ui/Ico';
import { LessonCard, type CardBoard } from './LessonCard';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

/** Lesson 0 for someone who has never played: five short cards, then on to the first lesson. Texts are `what.<step>.title` and `what.<step>.text`. */
const STEPS: CardBoard[] = [
  { fen: START },
  { fen: START },
  { fen: START, arrows: [{ from: 'g1', to: 'f3', tone: 'right' }, { from: 'e2', to: 'e4', tone: 'right' }] },
  { fen: 'R5k1/5ppp/8/8/8/8/8/6K1 b - - 0 1', arrows: [{ from: 'a8', to: 'g8', tone: 'muted' }] },
  { fen: START },
];

export default function WhatIsChess() {
  const { t } = useTranslation();
  const [step, setStep] = useState(0);
  return (
    <LessonCard title={t(`what.${step + 1}.title`)} text={t(`what.${step + 1}.text`)} board={STEPS[step]} done={step + 1} total={STEPS.length}>
      <div className="lc-row">
        {step > 0 && <button type="button" className="btn secondary" aria-label={t('what.back')} title={t('what.back')} onClick={() => setStep(step - 1)}><Ico name="back" /></button>}
        {step === STEPS.length - 1 ? (
          <Link className="btn btn-ico" to="/lesson/L1-U01-01" autoFocus><Ico name="play" /><span>{t('what.start')}</span></Link>
        ) : (
          <button type="button" className="btn btn-ico" autoFocus onClick={() => setStep(step + 1)}><Ico name="next" /><span>{t('what.next')}</span></button>
        )}
      </div>
    </LessonCard>
  );
}
