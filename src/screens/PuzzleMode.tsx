import { Icon } from '../app/Icon';
import { checkStamps } from '../stamps/award';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Puzzle } from '../chess/exercise/Puzzle';
import type { ExerciseStatus } from '../chess/exercise/shared';
import type { PuzzleExercise } from '../chess/exercise/types';
import { useFitBoard } from '../ui/useFitBoard';
import { TopBack } from '../ui/TopBack';
import { Segmented } from '../ui/Segmented';
import { SheruSays, ToBeat } from '../ui/bits';
import { Piece } from '../ui/Piece';
import { LeaveGuard } from '../ui/LeaveGuard';
import { Ico } from '../ui/Ico';
import { loadPlacement, type PuzzleItem } from '../puzzles/store';
import { usePuzzleStats } from '../puzzles/rating';
import { MODES, RULES, STORM_PENALTY, STORM_SECONDS, comboBonus, loadBest, runOrder, saveBest, seeded, type Mode } from '../puzzles/modes';
import { playSound } from '../sound/sound';
import { LoadFailed, Loading } from '../ui/Loading';

type Phase = 'intro' | 'run' | 'over';

interface RaceView { seed: number; opponent: string; mine: number | null; theirs: number | null; waiting: boolean; result: 'win' | 'loss' | 'draw' | null }

/** Puzzle Storm (3 minutes) and Puzzle Streak (until the first miss). Runs do not change the puzzle rating.
 *  With ?race=ID it is a race: the same puzzles as a friend (from the race's seed), one go, and the higher score wins. */
export default function PuzzleMode() {
  const raceId = Number(useSearchParams()[0].get('race')) || 0;
  const modeParam = useParams().mode;
  const mode: Mode = (!raceId && MODES.find((m) => m === modeParam)) || 'storm';
  const { seconds, strikes } = RULES[mode];
  const [misses, setMisses] = useState(0);
  const back = raceId ? '/play/races' : '/train';
  const [race, setRace] = useState<RaceView | null>(null);
  const { t } = useTranslation();
  const navigate = useNavigate();
  const stats = usePuzzleStats();
  const [order, setOrder] = useState<PuzzleItem[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [phase, setPhase] = useState<Phase>('intro');
  const [index, setIndex] = useState(0);
  const [solved, setSolved] = useState(0);
  const [combo, setCombo] = useState(0);
  const [seen, setSeen] = useState(0);
  const [status, setStatus] = useState<ExerciseStatus>('active');
  const [left, setLeft] = useState(STORM_SECONDS);
  const [note, setNote] = useState('');
  const [skipped, setSkipped] = useState(false);
  const [newBest, setNewBest] = useState(false);
  const [shake, setShake] = useState(0);
  const [best, setBest] = useState(() => loadBest());
  const endAt = useRef(0);
  const root = useRef<HTMLDivElement>(null);
  useFitBoard(root);
  const solvedRef = useRef(0);
  const timers = useRef<number[]>([]);
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));
  useEffect(() => () => timers.current.forEach((id) => window.clearTimeout(id)), []);

  useEffect(() => {
    let live = true;
    const fetchRace = (): Promise<RaceView | null> => (raceId ? fetch(`/api/races?id=${raceId}`).then((r) => (r.ok ? r.json() : Promise.reject(new Error('race')))).then((j: { race: RaceView }) => j.race) : Promise.resolve(null));
    void Promise.all([loadPlacement(), fetchRace()])
      .then(([pool, r]) => {
        if (!live) return;
        setRace(r);
        setOrder(r ? runOrder(pool, 1200, seeded(r.seed)) : runOrder(pool, stats?.rating ?? 1000));
      })
      .catch(() => live && setFailed(true));
    return () => { live = false; };
    // the order is drawn once per visit; a rating change mid-run must not reshuffle it
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [unsent, setUnsent] = useState<number | null>(null);
  /** Hand in a race score, and say so if the server did not take it. */
  function send(score: number) {
    setUnsent(null);
    void fetch('/api/races', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: raceId, score }) })
      .then((r) => { if (!r.ok && r.status !== 409) throw new Error('race'); return fetch(`/api/races?id=${raceId}`); })
      .then((r) => r.json())
      .then((j: { race?: RaceView }) => j.race && setRace(j.race))
      .catch(() => setUnsent(score));
  }
  function finish(score: number) {
    setPhase('over');
    if (raceId) send(score);
    const isBest = saveBest(mode, score);
    void checkStamps();
    setNewBest(isBest);
    setBest(loadBest());
  }
  const running = phase === 'run';
  useEffect(() => {
    if (!running || !seconds) return;
    const id = window.setInterval(() => {
      const s = Math.max(0, Math.ceil((endAt.current - Date.now()) / 1000));
      setLeft(s);
      if (s === 0) { window.clearInterval(id); finish(solvedRef.current); }
    }, 200);
    return () => window.clearInterval(id);
    // finish only reads refs and setters
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, mode, seconds]);

  function start() {
    timers.current.forEach((id) => window.clearTimeout(id));
    if (!raceId) setOrder((o) => (o ? runOrder({ 0: o }, stats?.rating ?? 1000) : o));
    solvedRef.current = 0; setIndex(0); setSolved(0); setSeen(0); setCombo(0); setStatus('active'); setNote(''); setSkipped(false); setNewBest(false);
    setMisses(0);
    setLeft(seconds);
    endAt.current = Date.now() + seconds * 1000;
    setPhase('run');
  }
  function advance() {
    // every puzzle once: a run that uses them all up ends, it does not start over
    if (index + 1 >= (order?.length ?? 0)) return finish(solvedRef.current);
    setIndex((i) => i + 1);
    setStatus('active');
    setShake(0);
    setNote('');
  }
  function onRight() {
    const n = solved + 1;
    const c = combo + 1;
    setSeen((x) => x + 1);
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
    setSeen((x) => x + 1);
    setCombo(0);
    if (strikes) {
      setMisses(misses + 1);
      if (misses + 1 >= strikes) { later(() => finish(solved), 1400); return; }
    } else {
      endAt.current -= STORM_PENALTY * 1000;
      setNote(t('modes.penalty', { n: STORM_PENALTY }));
    }
    later(advance, 1000);
  }

  const title = t(`modes.${mode}.title`);
  const p = order?.[index];

  if (failed) return <LoadFailed to={back} title={title} />;
  if (!order || !p) return <Loading to={back} title={title} />;

  const acc = seen ? Math.round((solved / seen) * 100) : 0;
  const score = phase === 'intro' && race?.mine != null ? race.mine : solved;
  const board4 = (
    <div className="card stat4">
      {([[t('md.score'), score], [t('md.combo'), `×${combo}`], [t('md.acc'), `${acc}%`], [t('md.best'), best[mode]]] as const).map(([k, v]) => (
        <span key={k}><span className="muted tiny">{k}</span><b className="num">{v}</b></span>
      ))}
    </div>
  );
  if (phase !== 'run') {
    const over = phase === 'over';
    const played = race?.mine != null; // a race is one go: already handed in
    const raceLine = race && unsent === null && (race.result ? t(`race.${race.result}`, { you: race.mine, them: race.theirs, name: `@${race.opponent}` }) : race.waiting || over ? t('race.waiting', { name: `@${race.opponent}` }) : '');
    return (
      <div className="pg">
        <TopBack to={back} title={raceId ? title : t('tr.quick')} />
        {!raceId && <Segmented<Mode> label={t('tr.quick')} value={mode} onChange={(m) => { setPhase('intro'); navigate(`/train/mode/${m}`, { replace: true }); }} options={MODES.map((m) => ({ value: m, label: t(`modes.tab.${m}`) }))} />}
        {over || played ? (
          <>
            <h2 className="display">{t('modes.overTitle')}</h2>
            {over && board4}
            {!over && <p className="rating-big">{score}</p>}
            {newBest && !raceId && <p><span className="badge brand">{t('modes.newBest')}</span></p>}
            {over && seen > 0 && <SheruSays><p>{t(`drill.close.${acc >= 85 ? 'sharp' : acc >= 60 ? 'steady' : 'slow'}`)}</p></SheruSays>}
            {raceLine && <p role="status"><strong>{raceLine}</strong></p>}
            {unsent !== null && <><p role="alert">{t('race.unsent')}</p><button type="button" className="btn secondary" onClick={() => send(unsent)}>{t('train.retry')}</button></>}
          </>
        ) : (
          <>
            {raceId > 0 && race && <h2 className="display">{t('race.title', { name: `@${race.opponent}` })}</h2>}
            <SheruSays><p>{t(`modes.rules.${mode}`, { penalty: STORM_PENALTY })}</p>{raceId > 0 && <p className="muted small">{t('race.rules')}</p>}</SheruSays>
            {!raceId && <ToBeat n={best[mode]} icon="bolt" />}
          </>
        )}
        <div className="pg-foot">
          {(!raceId || (!over && !played)) && <button type="button" className="btn btn-ico" onClick={start}><Ico name={over ? 'retry' : 'play'} /><span>{over ? t('modes.again') : t('modes.start')}</span></button>}
          {(raceId > 0 || over) && <Link className="btn secondary btn-ico" to={back}><Ico name="back" /><span>{raceId ? t('race.backRaces') : t('puzzle.backTrain')}</span></Link>}
        </div>
      </div>
    );
  }

  const ex: PuzzleExercise = { id: p.id, type: 'puzzle', fen: p.fen, line: p.solution, acceptAltMates: true, promptKey: 'puzzle.whiteToMove', explainKey: 'puzzle.shown' };
  const whiteToMove = p.fen.split(' ')[1] === 'w';
  const mm = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  return (
    <div ref={root} className="fit-screen split" style={{ ['--chrome' as string]: '300px' }}>
      <LeaveGuard when={running && seen > 0} title={t('modes.leave')} body={t('modes.leaveBody')} stay={t('modes.stay')} leave={t('go.leaveYes')} />
      <header className="lesson-top">
        <button type="button" className="icon-btn" aria-label={t('puzzle.close')} onClick={() => navigate(back)}><Icon name="close" size={20} /></button>
        <strong className="grow">{title}</strong>
        {strikes === 3 && <span className="strikes" role="img" aria-label={t('modes.strikes', { n: misses })}>{[0, 1, 2].map((i) => <i key={i} className={i < misses ? 'on' : ''}>✕</i>)}</span>}
        {seconds > 0 && <span className={`clock run${left <= 20 ? ' low' : ''}`} role="timer" aria-label={t('modes.timeLeft', { time: mm })}>{mm}</span>}
      </header>
      {board4}
      <div className="row-between">
        <h1 className="prompt to-move"><Piece code={whiteToMove ? 'wK' : 'bK'} size={26} />{t(whiteToMove ? 'cl.white' : 'cl.black')}</h1>
        <span className="small muted" aria-live="polite">{note}</span>
      </div>
      <Puzzle key={`${p.id}-${index}`} look={false} exercise={ex} status={status} shake={shake} onRight={onRight} onWrong={onWrong} onIllegal={() => undefined}
        tools={mode === 'streak' && !skipped ? <button type="button" className="btn secondary btn-ico" onClick={() => { setSkipped(true); advance(); }}><Ico name="skip" /><span>{t('md.skip1')}</span></button> : undefined}
        foot={null} />
    </div>
  );
}
