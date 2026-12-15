import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useLiveQuery } from 'dexie-react-hooks';
import { Puzzle } from '../chess/exercise/Puzzle';
import type { ExerciseStatus } from '../chess/exercise/shared';
import type { PuzzleExercise } from '../chess/exercise/types';
import { db } from '../progress/db';
import { updateSettings } from '../progress/settings';
import { ratingOfLevel } from '../rating/self';
import { TopBack } from '../ui/TopBack';
import { loadPlacement, type PuzzleItem } from '../puzzles/store';
import { levelAfterSix, pickSix, SIX, type PlacementPool } from '../placement/sixPuzzleCheck';
import { nextLevel, pickAt, resultLevel, START_LEVEL, TEN } from '../placement/tenPuzzleTest';

type Mode = 'six' | 'ten';

/** Placement: a six-puzzle check after a rating import, or a ten-puzzle test for people without a rating. */
export default function PlacementCheck() {
  const [params] = useSearchParams();
  const mode: Mode = params.get('mode') === 'ten' ? 'ten' : 'six';
  const { t } = useTranslation();
  const [pool, setPool] = useState<PlacementPool | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  // null means "no saved rating"; undefined means still loading.
  const rating = useLiveQuery(async () => (await db.rating.get('main')) ?? null, [], undefined);

  useEffect(() => {
    let live = true;
    loadPlacement().then((p) => live && setPool(p)).catch(() => live && setFailed(true));
    return () => { live = false; };
  }, [attempt]);

  const head = <TopBack to="/start" title={t('screen.check.title')} />;
  if (failed) {
    return (
      <div className="fit-screen">
        {head}
        <div className="card stack">
          <p>{t('check.loadError')}</p>
          <button type="button" className="btn secondary" onClick={() => { setFailed(false); setAttempt((a) => a + 1); }}>{t('train.retry')}</button>
          <Link className="btn secondary" to="/start">{t('check.back')}</Link>
        </div>
      </div>
    );
  }
  if (!pool || (mode === 'six' && rating === undefined)) {
    return <div className="fit-screen">{head}<p className="muted" role="status">{t('train.loading')}</p></div>;
  }
  const mapped = mode === 'six' ? rating?.mappedLevel ?? 1 : START_LEVEL;
  return <Run key={mode} mode={mode} pool={pool} mapped={mapped} />;
}

function Run({ mode, pool, mapped }: { mode: Mode; pool: PlacementPool; mapped: number }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const total = mode === 'six' ? SIX : TEN;
  const [six] = useState(() => (mode === 'six' ? pickSix(pool, mapped) : []));
  const [used, setUsed] = useState<Set<string>>(new Set());
  const [asked, setAsked] = useState<number[]>([]); // level of each puzzle answered (ten-test)
  const [level, setLevel] = useState(START_LEVEL); // ten-test: level of the next puzzle
  const [index, setIndex] = useState(0);
  const [right, setRight] = useState(0);
  const [status, setStatus] = useState<ExerciseStatus>('active');
  const [shake, setShake] = useState(0);
  const [illegal, setIllegal] = useState(false);
  const [canContinue, setCanContinue] = useState(false);
  const [result, setResult] = useState<number | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  // Level 1 from an import needs no check; start there at once.
  const skipCheck = mode === 'six' && (mapped <= 1 || six.length < SIX);
  useEffect(() => {
    if (!skipCheck) return;
    void updateSettings({ startLevel: Math.max(1, mapped), onboarded: true }).then(() => navigate('/', { replace: true }));
  }, [skipCheck, mapped, navigate]);
  const [ten, setTen] = useState<PuzzleItem | null>(() => (mode === 'ten' ? pickAt(pool, START_LEVEL, new Set()) : null));

  if (skipCheck) return <div className="fit-screen"><p className="muted" role="status">{t('train.loading')}</p></div>;

  const p: PuzzleItem | null = mode === 'six' ? six[index] ?? null : ten;
  const back = <TopBack to="/start" title={t('screen.check.title')} />;

  async function finish(level: number) {
    await updateSettings({ startLevel: level, selfRating: ratingOfLevel(level), selfSite: 'other', onboarded: true });
    setResult(level);
  }
  async function skip() {
    const lv = mode === 'six' ? mapped : 1;
    await updateSettings({ startLevel: lv, ...(mode === 'six' ? {} : { selfRating: ratingOfLevel(lv), selfSite: 'other' as const }), onboarded: true });
    navigate('/', { replace: true });
  }

  if (result !== null) {
    return (
      <div className="fit-screen">
        {back}
        <div className="card stack center">
          <h2>{t('check.result.title', { n: result, name: t(`level.${result}.name`) })}</h2>
          <p className="muted">{t('check.result.line')}</p>
        </div>
        <div className="lesson-foot">
          <button type="button" className="btn" onClick={() => navigate('/learn', { replace: true })}>{t('check.result.start')}</button>
        </div>
      </div>
    );
  }
  if (!p) {
    return <div className="fit-screen">{back}<p className="muted">{t('check.noPuzzles')}</p></div>;
  }

  const ex: PuzzleExercise = { id: p.id, type: 'puzzle', fen: p.fen, line: p.solution, acceptAltMates: true, promptKey: 'check.prompt', explainKey: 'check.shown' };

  function answered(ok: boolean) {
    setStatus(ok ? 'solved' : 'revealed');
    setCanContinue(false);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCanContinue(true), 500);
    if (ok) setRight((r) => r + 1);
    if (mode === 'ten') setAsked((a) => [...a, level]);
  }
  function next() {
    const n = index + 1;
    const wasRight = status === 'solved';
    const rightNow = right; // already counted in answered()
    if (n >= total) {
      void finish(mode === 'six' ? levelAfterSix(mapped, rightNow) : resultLevel(asked));
      return;
    }
    if (mode === 'ten') {
      const lv = nextLevel(level, wasRight);
      const usedNow = new Set(used).add(p!.id);
      setUsed(usedNow);
      setLevel(lv);
      setTen(pickAt(pool, lv, usedNow));
    }
    setIndex(n);
    setStatus('active');
    setShake(0);
    setIllegal(false);
    setCanContinue(false);
  }

  const whiteToMove = p.fen.split(' ')[1] === 'w';
  return (
    <div className="fit-screen split" style={{ ['--chrome' as string]: '300px' }}>
      <header className="lesson-top">
        <Link to="/start" className="icon-btn" aria-label={t('common.back')}>←</Link>
        <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={index}
          aria-label={t('check.progress', { n: index + 1, total })}>
          <div className="progress-fill" style={{ width: `${(index / total) * 100}%` }} />
        </div>
      </header>
      <p className="eyebrow">{t('check.progress', { n: index + 1, total })}</p>
      <h1 className="prompt">{t(whiteToMove ? 'puzzle.whiteToMove' : 'puzzle.blackToMove')}</h1>
      <Puzzle
        key={p.id}
        look={false}
        exercise={ex}
        status={status}
        shake={shake}
        onRight={() => answered(true)}
        onWrong={() => { setShake((s) => s + 1); answered(false); }}
        onIllegal={() => setIllegal(true)}
      />
      <div className="lesson-foot">
        {status === 'active' ? (
          <>
            <div className="feedback fb-illegal" aria-live="polite">{illegal ? t('puzzle.illegal') : ''}</div>
            <button type="button" className="btn secondary" onClick={() => answered(false)}>{t('check.dontKnow')}</button>
            <button type="button" className="btn secondary" onClick={() => void skip()}>{t('check.skip')}</button>
          </>
        ) : (
          <div className={`explain-panel ${status}`}>
            <div className={`feedback fb-${status === 'solved' ? 'right' : 'answer'}`} aria-live="polite">
              <span aria-hidden="true">{status === 'solved' ? '✓ ' : '✗ '}</span>
              {status === 'solved' ? t('puzzle.right') : t('check.shown')}
            </div>
            <button type="button" className="btn" disabled={!canContinue} onClick={next}>
              {index + 1 >= total ? t('check.seeResult') : t('puzzle.next')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
