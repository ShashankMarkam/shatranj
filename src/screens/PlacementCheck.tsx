import { Icon } from '../app/Icon';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { StepChip } from '../ui/StepChip';
import { useTranslation } from 'react-i18next';
import { Puzzle } from '../chess/exercise/Puzzle';
import type { ExerciseStatus } from '../chess/exercise/shared';
import type { PuzzleExercise } from '../chess/exercise/types';
import { db } from '../progress/db';
import { updateSettings } from '../progress/settings';
import { ratingOfLevel } from '../rating/self';
import { TopBack } from '../ui/TopBack';
import { Ico } from '../ui/Ico';
import { HintBtn } from '../ui/bits';
import { PuzzleSays } from '../ui/PuzzleSays';
import { useFitBoard } from '../ui/useFitBoard';
import { ideaOf } from '../puzzles/idea';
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
  // The level to check: the one just chosen or imported. Read once, because finishing the check changes it.
  const [chosen, setChosen] = useState<number | null>(null);
  useEffect(() => {
    let live = true;
    void db.settings.get('main').then((s) => live && setChosen(s?.startLevel ?? 1));
    return () => { live = false; };
  }, []);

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
  if (!pool || chosen === null) {
    return <div className="fit-screen">{head}<p className="muted" role="status">{t('train.loading')}</p></div>;
  }
  const mapped = mode === 'six' ? chosen : START_LEVEL;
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
  const [hint, setHint] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const root = useRef<HTMLDivElement>(null);
  useFitBoard(root);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  // Level 1 from an import needs no check; start there at once.
  const skipCheck = mode === 'six' && (mapped <= 1 || six.length < SIX);
  useEffect(() => {
    if (!skipCheck) return;
    void updateSettings({ startLevel: Math.max(1, mapped), onboarded: true }).then(() => navigate(`/start/plan?l=${Math.max(1, mapped)}`, { replace: true }));
  }, [skipCheck, mapped, navigate]);
  const [ten, setTen] = useState<PuzzleItem | null>(() => (mode === 'ten' ? pickAt(pool, START_LEVEL, new Set()) : null));

  if (skipCheck) return <div className="fit-screen"><p className="muted" role="status">{t('train.loading')}</p></div>;

  const p: PuzzleItem | null = mode === 'six' ? six[index] ?? null : ten;
  const back = <TopBack to="/start" title={t('screen.check.title')} />;

  async function finish(level: number) {
    await updateSettings({ startLevel: level, ...(mode === 'six' && level === mapped ? {} : { selfRating: ratingOfLevel(level), selfSite: 'other' as const }), onboarded: true });
    navigate(`/start/result?l=${level}&s=${right}&t=${total}`, { replace: true });
  }
  async function skip() {
    const lv = mode === 'six' ? mapped : 1;
    await updateSettings({ startLevel: lv, ...(mode === 'six' ? {} : { selfRating: ratingOfLevel(lv), selfSite: 'other' as const }), onboarded: true });
    navigate(`/start/plan?l=${lv}`, { replace: true });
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
    setHint(false);
    setStatus('active');
    setShake(0);
    setIllegal(false);
    setCanContinue(false);
  }

  const whiteToMove = p.fen.split(' ')[1] === 'w';
  return (
    <div ref={root} className="fit-screen split pz" style={{ ['--chrome' as string]: '385px' }}>
      <header className="lesson-top">
        <Link to="/start" className="icon-btn" aria-label={t('common.back')}><Icon name="back" size={22} /></Link>
        <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={index} aria-label={t('check.progress', { n: index + 1, total })}>
          <div className="progress-fill" style={{ width: `${(index / total) * 100}%` }} />
        </div>
        <span className="num small muted" aria-hidden="true">{index + 1}/{total}</span>
      </header>
      <div className="row-between meta-row"><strong>{t('check1.title')}</strong><StepChip n={3} /></div>
      <PuzzleSays white={whiteToMove} feedback={status === 'solved' ? 'right' : status === 'revealed' ? 'answer' : illegal ? 'illegal' : 'none'} idea={ideaOf(p.themes)} />
      <Puzzle
        key={p.id}
        look={false}
        exercise={ex}
        status={status}
        shake={shake}
        onRight={() => answered(true)}
        onWrong={() => { setShake((s) => s + 1); answered(false); }}
        onIllegal={() => setIllegal(true)}
        foot={status === 'active' ? (<>
          <div className="row-between">
            <p className="muted small grow" style={{ margin: 0 }} aria-live="polite">{hint ? t('check1.hint') : `${t(mode === 'six' ? 'check1.six' : 'check1.ten', { total })} ${t('check1.notimer')}`}</p>
            <HintBtn disabled={hint} onClick={() => setHint(true)} />
          </div>
          <button type="button" className="btn secondary btn-ico" onClick={() => void skip()}><Ico name="skip" /><span>{t('check1.skip')}</span></button>
        </>) : (
          <button type="button" className="btn btn-ico" disabled={!canContinue} onClick={next}><Ico name="next" /><span>{index + 1 >= total ? t('check.seeResult') : t('puzzle.next')}</span></button>
        )}
      />
    </div>
  );
}
