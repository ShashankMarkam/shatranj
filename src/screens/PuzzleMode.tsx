import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Puzzle } from '../chess/exercise/Puzzle';
import type { ExerciseStatus } from '../chess/exercise/shared';
import type { PuzzleExercise } from '../chess/exercise/types';
import { TopBack } from '../ui/TopBack';
import { Icon } from '../app/Icon';
import { loadPlacement, type PuzzleItem } from '../puzzles/store';
import { usePuzzleStats } from '../puzzles/rating';
import { STORM_PENALTY, STORM_SECONDS, comboBonus, loadBest, runOrder, saveBest, type Mode } from '../puzzles/modes';
import { playSound } from '../sound/sound';

type Phase = 'intro' | 'run' | 'over';

/** Puzzle Storm (3 minutes) and Puzzle Streak (until the first miss). Runs do not change the puzzle rating. */
export default function PuzzleMode() {
  const mode: Mode = useParams().mode === 'streak' ? 'streak' : 'storm';
  const { t } = useTranslation();
  const navigate = useNavigate();
  const stats = usePuzzleStats();
  const [order, setOrder] = useState<PuzzleItem[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [phase, setPhase] = useState<Phase>('intro');
  const [index, setIndex] = useState(0);
  const [solved, setSolved] = useState(0);
  const [combo, setCombo] = useState(0);
  const [status, setStatus] = useState<ExerciseStatus>('active');
  const [left, setLeft] = useState(STORM_SECONDS);
  const [note, setNote] = useState('');
  const [skipped, setSkipped] = useState(false);
  const [newBest, setNewBest] = useState(false);
  const [shake, setShake] = useState(0);
  const [best, setBest] = useState(() => loadBest());
  const endAt = useRef(0);
  const solvedRef = useRef(0);
  const timers = useRef<number[]>([]);
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));
  useEffect(() => () => timers.current.forEach((id) => window.clearTimeout(id)), []);

  useEffect(() => {
    let live = true;
    void loadPlacement().then((pool) => live && setOrder(runOrder(pool, stats?.rating ?? 1000))).catch(() => live && setFailed(true));
    return () => { live = false; };
    // the order is drawn once per visit; a rating change mid-run must not reshuffle it
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function finish(score: number) {
    setPhase('over');
    const isBest = saveBest(mode, score);
    setNewBest(isBest);
    setBest(loadBest());
  }
  const running = phase === 'run';
  useEffect(() => {
    if (!running || mode !== 'storm') return;
    const id = window.setInterval(() => {
      const s = Math.max(0, Math.ceil((endAt.current - Date.now()) / 1000));
      setLeft(s);
      if (s === 0) { window.clearInterval(id); finish(solvedRef.current); }
    }, 200);
    return () => window.clearInterval(id);
    // finish only reads refs and setters
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, mode]);

  function start() {
    timers.current.forEach((id) => window.clearTimeout(id));
    setOrder((o) => (o ? runOrder({ 0: o }, stats?.rating ?? 1000) : o));
    solvedRef.current = 0; setIndex(0); setSolved(0); setCombo(0); setStatus('active'); setNote(''); setSkipped(false); setNewBest(false);
    setLeft(STORM_SECONDS);
    endAt.current = Date.now() + STORM_SECONDS * 1000;
    setPhase('run');
  }
  function advance() {
    setIndex((i) => i + 1);
    setStatus('active');
    setShake(0);
    setNote('');
  }
  function onRight() {
    const n = solved + 1;
    const c = combo + 1;
    setSolved(n);
    solvedRef.current = n;
    setCombo(c);
    playSound('right');
    const bonus = mode === 'storm' ? comboBonus(c) : 0;
    if (bonus) { endAt.current += bonus * 1000; setNote(t('modes.bonus', { n: bonus })); }
    setStatus('solved');
    later(advance, 350);
  }
  function onWrong() {
    playSound('wrong');
    setShake((s) => s + 1);
    setStatus('revealed');
    setCombo(0);
    if (mode === 'streak') {
      later(() => finish(solved), 1400);
      return;
    }
    endAt.current -= STORM_PENALTY * 1000;
    setNote(t('modes.penalty', { n: STORM_PENALTY }));
    later(advance, 1000);
  }

  const title = t(`modes.${mode}.title`);
  const p = order?.[index % (order?.length || 1)];

  if (failed) return <div className="fit-screen"><TopBack to="/train" title={title} preview={false} /><p>{t('train.loadError')}</p></div>;
  if (!order || !p) return <div className="fit-screen"><TopBack to="/train" title={title} preview={false} /><p className="muted" role="status">{t('train.loading')}</p></div>;

  if (phase !== 'run') {
    const over = phase === 'over';
    return (
      <div className="fit-screen">
        <TopBack to="/train" title={title} preview={false} />
        <div className="card stack center">
          <Icon name={mode === 'storm' ? 'patang' : 'diya'} size={56} />
          {over ? (
            <>
              <h2>{t('modes.overTitle')}</h2>
              <p className="big-score">{t('modes.score', { n: solved })}</p>
              {newBest && <p className="eyebrow">{t('modes.newBest')}</p>}
            </>
          ) : (
            <>
              <h2>{title}</h2>
              <p>{t(`modes.rules.${mode}`, { penalty: STORM_PENALTY })}</p>
            </>
          )}
          <p className="muted small">{t('modes.best', { n: best[mode] })}</p>
        </div>
        <div className="lesson-foot">
          <button type="button" className="btn" onClick={start}>{over ? t('modes.again') : t('modes.start')}</button>
          <Link className="btn secondary" to="/train">{t('puzzle.backTrain')}</Link>
        </div>
      </div>
    );
  }

  const ex: PuzzleExercise = { id: p.id, type: 'puzzle', fen: p.fen, line: p.solution, acceptAltMates: true, promptKey: 'puzzle.whiteToMove', explainKey: 'puzzle.shown' };
  const whiteToMove = p.fen.split(' ')[1] === 'w';
  const mm = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  return (
    <div className="fit-screen split" style={{ ['--chrome' as string]: '300px' }}>
      <header className="lesson-top">
        <button type="button" className="icon-btn" aria-label={t('puzzle.close')} onClick={() => navigate('/train')}>✕</button>
        {mode === 'storm' ? (
          <div className="progress" role="timer" aria-label={t('modes.timeLeft', { time: mm })}>
            <div className="progress-fill" style={{ width: `${Math.min(100, (left / STORM_SECONDS) * 100)}%` }} />
          </div>
        ) : <div className="grow" />}
        {mode === 'storm' && <strong className="mode-time">{mm}</strong>}
      </header>
      <div className="row-between meta-row">
        <span className="eyebrow">{t('modes.score', { n: solved })}</span>
        <span className="eyebrow" aria-live="polite">{note || (combo > 1 ? t('modes.combo', { n: combo }) : '')}</span>
        {mode === 'streak' && !skipped && status === 'active' && (
          <button type="button" className="btn secondary compact" onClick={() => { setSkipped(true); advance(); }}>{t('modes.skip')}</button>
        )}
      </div>
      <h1 className="prompt">{t(whiteToMove ? 'puzzle.whiteToMove' : 'puzzle.blackToMove')}</h1>
      <Puzzle key={`${p.id}-${index}`} exercise={ex} status={status} shake={shake} onRight={onRight} onWrong={onWrong} onIllegal={() => undefined} />
    </div>
  );
}
