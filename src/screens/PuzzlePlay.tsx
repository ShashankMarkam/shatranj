import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Puzzle } from '../chess/exercise/Puzzle';
import type { ExerciseStatus } from '../chess/exercise/shared';
import type { PuzzleExercise } from '../chess/exercise/types';
import { TopBack } from '../ui/TopBack';
import { inLevel, loadTheme, logPuzzle, pickSession, solvedIds, type PuzzleItem } from '../puzzles/store';
import { recordPuzzleSolved } from '../progress/recordPuzzle';
import { usePuzzleStats } from '../puzzles/rating';
import { playSound } from '../sound/sound';
import { Icon } from '../app/Icon';
import { addPositionCard } from '../review/queue';

type Feedback = 'none' | 'tryAgain' | 'right' | 'answer' | 'illegal';

/** Plays a set of up to 10 puzzles from one theme and level. */
export default function PuzzlePlay() {
  const { theme = '', level = '1' } = useParams();
  const { t } = useTranslation();
  const [set, setSet] = useState<PuzzleItem[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [round, setRound] = useState(0);

  useEffect(() => {
    let live = true;
    Promise.all([loadTheme(theme), solvedIds()])
      .then(([items, solved]) => { if (live) setSet(pickSession(inLevel(items, Number(level)), solved)); })
      .catch(() => live && setFailed(true));
    return () => { live = false; };
  }, [theme, level, attempt, round]);

  if (failed) {
    return (
      <div className="fit-screen">
        <TopBack to={`/train/${theme}`} title={t(`ptheme.${theme}`)} />
        <div className="card stack">
          <p>{t('train.loadError')}</p>
          <button type="button" className="btn secondary" onClick={() => { setFailed(false); setAttempt((a) => a + 1); }}>{t('train.retry')}</button>
        </div>
      </div>
    );
  }
  if (!set) {
    return (
      <div className="fit-screen">
        <TopBack to={`/train/${theme}`} title={t(`ptheme.${theme}`)} />
        <p className="muted" role="status">{t('train.loading')}</p>
      </div>
    );
  }
  return <Session key={`${theme}-${level}-${round}`} backTo={`/train/${theme}`} title={t(`ptheme.${theme}`)} set={set} onMore={() => { setSet(null); setRound((r) => r + 1); }} />;
}

export function Session({ backTo, title, set, onMore, backLabel }: { backTo: string; title: string; set: PuzzleItem[]; onMore?: () => void; backLabel?: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [index, setIndex] = useState(0);
  const [tries, setTries] = useState(0);
  const [status, setStatus] = useState<ExerciseStatus>('active');
  const [feedback, setFeedback] = useState<Feedback>('none');
  const [shake, setShake] = useState(0);
  const [canContinue, setCanContinue] = useState(false);
  const [firstTry, setFirstTry] = useState(0);
  const [finished, setFinished] = useState(false);
  const [change, setChange] = useState<{ rating: number; delta: number } | null>(null);
  const stats = usePuzzleStats();
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  if (set.length === 0) {
    return (
      <div className="fit-screen">
        <TopBack to={backTo} title={title} />
        <p className="muted">{t('train.noneAtLevel')}</p>
      </div>
    );
  }

  if (finished) {
    return (
      <div className="fit-screen">
        <TopBack to={backTo} title={title} />
        <div className="card stack center">
          <h2>{t('puzzle.doneTitle')}</h2>
          <p>{t('puzzle.doneScore', { ok: firstTry, total: set.length })}</p>
        </div>
        <div className="lesson-foot">
          {onMore && <button type="button" className="btn" onClick={onMore}>{t('puzzle.again')}</button>}
          <Link className={`btn${onMore ? ' secondary' : ''}`} to={backTo}>{backLabel ?? t('puzzle.backTheme')}</Link>
        </div>
      </div>
    );
  }

  const p = set[index];
  const ex: PuzzleExercise = {
    id: p.id, type: 'puzzle', fen: p.fen, line: p.solution, acceptAltMates: true,
    promptKey: 'puzzle.whiteToMove', explainKey: 'puzzle.shown',
  };
  const whiteToMove = p.fen.split(' ')[1] === 'w';

  function resolve(next: ExerciseStatus, fb: Feedback) {
    setStatus(next);
    setFeedback(fb);
    setCanContinue(false);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCanContinue(true), 600);
  }
  function onRight() {
    if (tries === 0) setFirstTry((n) => n + 1);
    void logPuzzle(p.id, tries === 0, p).then(setChange);
    if (tries === 0) void recordPuzzleSolved();
    playSound(tries === 0 ? 'right' : 'wrong');
    resolve('solved', 'right');
  }
  function onWrong() {
    const n = tries + 1;
    setTries(n);
    setShake((s) => s + 1);
    if (n === 1) { setFeedback('tryAgain'); return; }
    void logPuzzle(p.id, false, p).then(setChange);
    void addPositionCard(p.fen, p.solution, 'puzzle');
    playSound('wrong');
    resolve('revealed', 'answer');
  }
  function next() {
    if (index + 1 >= set.length) { setFinished(true); return; }
    setIndex(index + 1);
    setTries(0);
    setStatus('active');
    setFeedback('none');
    setShake(0);
    setChange(null);
    setCanContinue(false);
  }
  const text = {
    none: '', tryAgain: t('puzzle.tryAgain'), right: t('puzzle.right'), answer: t('puzzle.shown'), illegal: t('puzzle.illegal'),
  }[feedback];

  return (
    <div className="fit-screen split" style={{ ['--chrome' as string]: '345px' }}>
      <header className="lesson-top">
        <button type="button" className="icon-btn" aria-label={t('puzzle.close')} onClick={() => navigate(backTo)}>✕</button>
        <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={set.length} aria-valuenow={index}
          aria-label={t('puzzle.progress', { n: index + 1, total: set.length })}>
          <div className="progress-fill" style={{ width: `${(index / set.length) * 100}%` }} />
        </div>
      </header>
      <div className="row-between meta-row">
        <span className="eyebrow">{t('puzzle.yourRating', { n: stats?.rating ?? '…' })}</span>
        <span className="streak-bar" role="img" aria-label={t('puzzle.streak', { count: stats?.streak ?? 0 })}>
          {Array.from({ length: 10 }, (_, i) => {
            const r = (stats?.recent ?? [])[i - (10 - (stats?.recent.length ?? 0))];
            return <i key={i} className={r === undefined ? '' : r ? 'ok' : 'miss'} />;
          })}
          <span className="streak-n"><Icon name="diya" size={18} width={4} /> {stats?.streak ?? 0}</span>
        </span>
      </div>
      <h1 className="prompt">{t(whiteToMove ? 'puzzle.whiteToMove' : 'puzzle.blackToMove')}</h1>
      <Puzzle key={p.id} exercise={ex} status={status} shake={shake} onRight={onRight} onWrong={onWrong} onIllegal={() => setFeedback('illegal')} />
      <div className="lesson-foot">
        {status === 'active' ? (
          <div className={`feedback fb-${feedback}`} aria-live="polite">{feedback === 'tryAgain' && <span aria-hidden="true">✗ </span>}{text}</div>
        ) : (
          <div className={`explain-panel ${status}`}>
            <div className={`feedback fb-${feedback}`} aria-live="polite">
              <span aria-hidden="true">{feedback === 'right' ? '✓ ' : '✗ '}</span>{text}
            </div>
            {change && <p className="rating-change" aria-live="polite">{t('puzzle.ratingChange', { n: change.rating, delta: `${change.delta >= 0 ? '+' : '−'}${Math.abs(change.delta)}`, p: p.rating })}</p>}
            <a className="muted small" href={p.gameUrl} target="_blank" rel="noreferrer">{t('puzzle.fromGame')}</a>
            <button type="button" className="btn" disabled={!canContinue} onClick={next}>
              {index + 1 >= set.length ? t('puzzle.finish') : t('puzzle.next')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
