import { Icon } from '../app/Icon';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Puzzle } from '../chess/exercise/Puzzle';
import type { ExerciseStatus } from '../chess/exercise/shared';
import type { PuzzleExercise } from '../chess/exercise/types';
import { useFitBoard } from '../ui/useFitBoard';
import { TopBack } from '../ui/TopBack';
import { LineChart } from '../ui/LineChart';
import { Ico } from '../ui/Ico';
import { loadPlacement } from '../puzzles/store';
import { loadMissed } from '../puzzles/missed';
import { usePuzzleStats } from '../puzzles/rating';
import { CYCLES, buildSet, fmtMs, loadWood, saveWood, targetMs, type WoodSet } from '../train/woodpecker';
import { playSound } from '../sound/sound';

/** Woodpecker: one fixed set of puzzles, solved again and again. Each cycle should take less time. */
export default function Woodpecker() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const stats = usePuzzleStats();
  const [set, setSet] = useState<WoodSet | null>(null);
  const [failed, setFailed] = useState(false);
  const [running, setRunning] = useState(false);
  const [index, setIndex] = useState(0);
  const [solved, setSolved] = useState(0);
  const [status, setStatus] = useState<ExerciseStatus>('active');
  const [now, setNow] = useState(0);
  const [last, setLast] = useState<{ ms: number; solved: number } | null>(null);
  const startedAt = useRef(0);
  const root = useRef<HTMLDivElement>(null);
  useFitBoard(root);
  const [startMs, setStartMs] = useState(0);
  const solvedRef = useRef(0);
  const timers = useRef<number[]>([]);
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));
  useEffect(() => () => timers.current.forEach((id) => window.clearTimeout(id)), []);

  useEffect(() => {
    if (stats === undefined || set) return;
    let live = true;
    (async () => {
      const saved = await loadWood();
      if (saved?.items.length) return live && setSet(saved);
      const [pool, missed] = await Promise.all([loadPlacement(), loadMissed(8)]);
      const fresh: WoodSet = { items: buildSet(pool, missed, stats.rating), cycles: [] };
      await saveWood(fresh);
      if (live) setSet(fresh);
    })().catch(() => live && setFailed(true));
    return () => { live = false; };
  }, [stats, set]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [running]);

  async function newSet() {
    const [pool, missed] = await Promise.all([loadPlacement(), loadMissed(8)]);
    const fresh: WoodSet = { items: buildSet(pool, missed, stats?.rating ?? 1000), cycles: [] };
    await saveWood(fresh);
    setSet(fresh); setLast(null);
  }
  function start() {
    solvedRef.current = 0;
    setIndex(0); setSolved(0); setStatus('active'); setLast(null);
    startedAt.current = Date.now(); setStartMs(startedAt.current); setNow(startedAt.current);
    setRunning(true);
  }
  function advance() {
    if (!set) return;
    if (index + 1 >= set.items.length) {
      const ms = Date.now() - startedAt.current;
      const next: WoodSet = { ...set, cycles: [...set.cycles, { ms, solved: solvedRef.current, at: new Date().toISOString() }] };
      setSet(next);
      void saveWood(next);
      setLast({ ms, solved: solvedRef.current });
      setRunning(false);
      return;
    }
    setIndex((i) => i + 1);
    setStatus('active');
  }
  function onRight() {
    solvedRef.current += 1;
    setSolved(solvedRef.current);
    playSound('right');
    setStatus('solved');
    later(advance, 350);
  }
  function onWrong() {
    playSound('wrong');
    setStatus('revealed');
    later(advance, 1300);
  }

  if (failed) return <div className="fit-screen"><TopBack to="/train" title={t('wood.title')} /><p>{t('train.loadError')}</p></div>;
  if (!set) return <div className="fit-screen"><TopBack to="/train" title={t('wood.title')} /><p className="muted" role="status">{t('train.loading')}</p></div>;

  if (running) {
    const p = set.items[index];
    const ex: PuzzleExercise = { id: p.id, type: 'puzzle', fen: p.fen, line: p.solution, acceptAltMates: true, promptKey: 'puzzle.whiteToMove', explainKey: 'puzzle.shown' };
    const whiteToMove = p.fen.split(' ')[1] === 'w';
    return (
      <div ref={root} className="fit-screen split" style={{ ['--chrome' as string]: '300px' }}>
        <header className="lesson-top">
          <button type="button" className="icon-btn" aria-label={t('puzzle.close')} onClick={() => navigate('/train')}><Icon name="close" size={20} /></button>
          <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={set.items.length} aria-valuenow={index}>
            <div className="progress-fill" style={{ width: `${(index / set.items.length) * 100}%` }} />
          </div>
          <span className="clock run">{fmtMs(now - startMs)}</span>
        </header>
        <div className="row-between meta-row">
          <span className="eyebrow">{t('wood.count', { n: index + 1, total: set.items.length })}</span>
          <span className="eyebrow">{t('modes.score', { n: solved })}</span>
        </div>
        <h1 className="prompt">{t(whiteToMove ? 'puzzle.whiteToMove' : 'puzzle.blackToMove')}</h1>
        <Puzzle key={`${p.id}-${index}`} look={false} exercise={ex} status={status} shake={0} onRight={onRight} onWrong={onWrong} onIllegal={() => undefined} foot={null} />
      </div>
    );
  }

  const done = set.cycles.length >= CYCLES;
  const target = targetMs(set.cycles);
  const points = set.cycles.map((c) => ({ at: c.at, rating: Math.round(c.ms / 1000) }));
  return (
    <div className="pg">
      <TopBack to="/train" title={t('wood.title')} />
      <h2 className="display" style={{ fontSize: 26 }}>{t('wood.set', { n: set.items.length })}</h2>
      <p className="muted small">{t('wood.about')}</p>
      <div className="card row-between">
        <span><span className="muted tiny">{t('wood.cycle')}</span><br /><b className="num" style={{ fontSize: 22 }}>{t('wood.cycleOf', { n: Math.min(set.cycles.length + 1, CYCLES), total: CYCLES })}</b></span>
        <span><span className="muted tiny">{t('wood.target')}</span><br /><b className="num" style={{ fontSize: target ? 22 : 15 }}>{target ? fmtMs(target) : t('wood.firstRun')}</b></span>
      </div>
      {last && <p role="status"><strong>{t('wood.lastRun', { time: fmtMs(last.ms), solved: last.solved, total: set.items.length })}</strong></p>}
      {points.length > 0 && <span className="field-label">{t('wood.chart')}</span>}
      {points.length >= 2 && <LineChart points={points} label={t('wood.chart')} />}
      {points.length === 1 && <p className="muted small">{t('wood.firstDone', { time: fmtMs(set.cycles[0].ms) })}</p>}
      <div className="pg-foot">
        {done
          ? <button type="button" className="btn btn-ico" onClick={() => void newSet()}><Ico name="refresh" /><span>{t('wood.newSet')}</span></button>
          : <button type="button" className="btn btn-ico" onClick={start}><Ico name="play" /><span>{set.cycles.length ? t('wood.continue', { n: set.cycles.length + 1 }) : t('wood.start')}</span></button>}
        {set.cycles.length > 0 && !done && <button type="button" className="btn secondary btn-ico" onClick={() => void newSet()}><Ico name="refresh" /><span>{t('wood.newSet')}</span></button>}
      </div>
    </div>
  );
}
