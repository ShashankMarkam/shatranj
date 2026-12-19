import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Board } from '../chess/Board';
import type { Square } from '../chess/exercise/types';
import { TopBack } from '../ui/TopBack';
import { Segmented } from '../ui/Segmented';
import { loadBest, saveBest } from '../train/best';
import { isDark, randomSquare } from '../train/vision';
import { playSound } from '../sound/sound';

const SECONDS = 120;
const EMPTY = '8/8/8/8/8/8/8/8 w - - 0 1';
type Drill = 'find' | 'colour';

/** Board vision: two minutes of finding squares by name, or saying whether a square is light or dark. */
export default function BoardVision() {
  const { t } = useTranslation();
  const [drill, setDrill] = useState<Drill>('find');
  const [phase, setPhase] = useState<'intro' | 'run' | 'over'>('intro');
  const [target, setTarget] = useState('e4');
  const [score, setScore] = useState(0);
  const [tries, setTries] = useState(0);
  const [left, setLeft] = useState(SECONDS);
  const [flash, setFlash] = useState<{ sq: string; kind: 'right' | 'wrong' } | null>(null);
  const [newBest, setNewBest] = useState(false);
  const endAt = useRef(0);
  const scoreRef = useRef(0);
  const flashTimer = useRef(0);
  useEffect(() => () => window.clearTimeout(flashTimer.current), []);
  const bestKey = `vision-${drill}`;

  useEffect(() => {
    if (phase !== 'run') return;
    const id = window.setInterval(() => {
      const s = Math.max(0, Math.ceil((endAt.current - Date.now()) / 1000));
      setLeft(s);
      if (s === 0) {
        window.clearInterval(id);
        setNewBest(saveBest(bestKey, scoreRef.current));
        setPhase('over');
      }
    }, 200);
    return () => window.clearInterval(id);
  }, [phase, bestKey]);

  function start() {
    scoreRef.current = 0;
    setScore(0); setTries(0); setLeft(SECONDS); setFlash(null); setNewBest(false);
    setTarget(randomSquare());
    endAt.current = Date.now() + SECONDS * 1000;
    setPhase('run');
  }
  function answer(ok: boolean, sq: string) {
    setTries((n) => n + 1);
    if (ok) { scoreRef.current += 1; setScore(scoreRef.current); }
    playSound(ok ? 'right' : 'wrong');
    setFlash({ sq, kind: ok ? 'right' : 'wrong' });
    window.clearTimeout(flashTimer.current);
    flashTimer.current = window.setTimeout(() => setFlash(null), 350);
    if (ok || drill === 'colour') setTarget((cur) => randomSquare(cur));
  }

  const mm = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  if (phase !== 'run') {
    const over = phase === 'over';
    return (
      <div className="fit-screen">
        <TopBack to="/train" title={t('vision.title')} />
        <div className="card stack center">
          {over ? (
            <>
              <h2>{t('vision.over')}</h2>
              <p className="big-score">{t('vision.score', { n: score })}</p>
              <p className="muted">{t('vision.acc', { n: tries ? Math.round((score / tries) * 100) : 0 })}</p>
              {newBest && <p className="eyebrow">{t('vision.newBest')}</p>}
            </>
          ) : (
            <>
              <h2>{t('vision.sub')}</h2>
              <p>{drill === 'find' ? t('vision.find.rule') : t('vision.colour.rule')}</p>
            </>
          )}
          <Segmented
            label={t('vision.pick')}
            value={drill}
            onChange={(v) => setDrill(v as Drill)}
            options={[{ value: 'find', label: t('vision.find') }, { value: 'colour', label: t('vision.colour') }]}
          />
          <p className="muted small">{t('vision.best', { n: loadBest(bestKey) })}</p>
        </div>
        <div className="lesson-foot">
          <button type="button" className="btn" onClick={start}>{over ? t('vision.again') : t('vision.start')}</button>
        </div>
      </div>
    );
  }

  return (
    <div className="fit-screen split" style={{ ['--chrome' as string]: '270px' }}>
      <header className="lesson-top">
        <button type="button" className="icon-btn" aria-label={t('puzzle.close')} onClick={() => { setNewBest(saveBest(bestKey, scoreRef.current)); setPhase('over'); }}>✕</button>
        <div className="progress" role="timer" aria-label={t('modes.timeLeft', { time: mm })}>
          <div className="progress-fill" style={{ width: `${(left / SECONDS) * 100}%` }} />
        </div>
        <strong className="mode-time">{mm}</strong>
      </header>
      <div className="row-between meta-row">
        <span className="eyebrow">{t('vision.score', { n: score })}</span>
      </div>
      <h1 className="prompt">{drill === 'find' ? t('vision.tap', { sq: target }) : t('vision.which', { sq: target })}</h1>
      {drill === 'find' ? (
        <Board
          fen={EMPTY}
          free
          coords={false}
          interactive
          onTapSquare={(sq: Square) => answer(sq === target, sq)}
          highlights={flash ? { [flash.sq]: [flash.kind] } : {}}
        />
      ) : (
        <div className="lesson-foot vision-pick">
          <button type="button" className="btn" onClick={() => answer(!isDark(target), target)}>{t('vision.light')}</button>
          <button type="button" className="btn secondary" onClick={() => answer(isDark(target), target)}>{t('vision.dark')}</button>
        </div>
      )}
    </div>
  );
}
