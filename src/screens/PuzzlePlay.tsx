import { backTarget } from '../app/back';
import { useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Puzzle } from '../chess/exercise/Puzzle';
import type { ExerciseStatus } from '../chess/exercise/shared';
import type { PuzzleExercise } from '../chess/exercise/types';
import { Ico } from '../ui/Ico';
import { Ctl } from './gameParts';
import { useFitBoard } from '../ui/useFitBoard';
import { TopBack } from '../ui/TopBack';
import { inLevel, loadTheme, logPuzzle, pickSession, seenIds, type PuzzleItem } from '../puzzles/store';
import { RatingCount } from '../ui/ResultArt';
import { recordPuzzleSolved } from '../progress/recordPuzzle';
import { usePuzzleStats } from '../puzzles/rating';
import { playSound } from '../sound/sound';
import { Icon } from '../app/Icon';
import { addPositionCard, gradePuzzleCard } from '../review/queue';
import { ideaOf } from '../puzzles/idea';
import { ALL_THEME_IDS } from '../puzzles/themes';
import { Finish } from '../ui/Finish';
import { StampArt } from '../stamps/StampArt';
import { LastBoard, PuzzleSays, type PuzzleFeedback } from '../ui/PuzzleSays';
import type { Why } from '../chess/why';
import { LoadFailed, Loading } from '../ui/Loading';


/** Plays a set of up to 10 puzzles from one theme and level. */
export default function PuzzlePlay() {
  const { theme = '', level = '1' } = useParams();
  return <ThemeRun key={`${theme}-${level}`} theme={theme} level={level} />; // another address starts clean
}

function ThemeRun({ theme, level }: { theme: string; level: string }) {
  const { t } = useTranslation();
  const [set, setSet] = useState<PuzzleItem[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [round, setRound] = useState(0);

  useEffect(() => {
    let live = true;
    Promise.all([loadTheme(theme), seenIds()])
      .then(([items, solved]) => { if (live) setSet(pickSession(inLevel(items, Number(level)), solved)); })
      .catch(() => live && setFailed(true));
    return () => { live = false; };
  }, [theme, level, round]);

  if (!ALL_THEME_IDS.some((x) => x === theme)) return <Navigate to="/train" replace />; // an old or mistyped address
  if (failed) return <LoadFailed to={`/train/${theme}`} title={t(`ptheme.${theme}`)} />;
  if (!set) return <Loading to={`/train/${theme}`} title={t(`ptheme.${theme}`)} />;
  return <Session key={`${theme}-${level}-${round}`} backTo={`/train/${theme}`} title={t(`ptheme.${theme}`)} set={set} onMore={() => { setSet(null); setRound((r) => r + 1); }} />;
}

export function Session({ backTo, title, set, onMore, backLabel, review = false }: { backTo: string; title: string; set: PuzzleItem[]; onMore?: () => void; backLabel?: string; review?: boolean }) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [index, setIndex] = useState(0);
  const [tries, setTries] = useState(0);
  const [status, setStatus] = useState<ExerciseStatus>('active');
  const [feedback, setFeedback] = useState<PuzzleFeedback>('none');
  const [shake, setShake] = useState(0);
  const [why, setWhy] = useState<Why | null>();
  const [canContinue, setCanContinue] = useState(false);
  const [firstTry, setFirstTry] = useState(0);
  const [finished, setFinished] = useState(false);
  const [change, setChange] = useState<{ rating: number; delta: number } | null>(null);
  const [gain, setGain] = useState(0); // rating won or lost over the set
  const [said, setSaid] = useState(''); // the hint, or the other side's reply
  const [helped, setHelped] = useState(false); // a hint was used on this puzzle
  const [saved, setSaved] = useState(false);
  const stats = usePuzzleStats();
  const timer = useRef<number | undefined>(undefined);
  const recorded = useRef(new Set<string>());
  const root = useRef<HTMLDivElement>(null);
  useFitBoard(root);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  if (set.length === 0) {
    return (
      <div className="fit-screen">
        <TopBack to={backTo} title={title} />
        <p className="muted">{t('overhaul.noFresh')}</p><button className="btn" type="button" onClick={()=>navigate('/train')}>{t('puzzle.backTrain')}</button>
      </div>
    );
  }

  if (finished) {
    const one = set.length === 1;
    return (<>
      <LastBoard fen={set[index].fen} line={set[index].solution} />
      <Finish
        art={<StampArt id="end-puzzle" earned={!one || firstTry > 0} size={120} thump />}
        title={one ? t(firstTry ? 'puzzle.one.right' : 'puzzle.one.wrong') : t('puzzle.doneTitle')}
        big={!one && <>{firstTry}<span className="muted">/{set.length}</span></>}
        note={stats && <>{t('tr.puzzleRating')} <span className="num">{stats.rating}</span>{gain !== 0 && <strong className={`num ${gain > 0 ? 'up' : 'down'}`}> {gain > 0 ? '+' : '−'}{Math.abs(gain)}</strong>}</>}
        back={{ to: backTo, label: backLabel ?? t('puzzle.backTheme') }}
      >
        {onMore && <button type="button" className="btn btn-ico" onClick={onMore}><Ico name="next" /><span>{t('puzzle.again')}</span></button>}
      </Finish>
    </>);
  }

  const p = set[index];
  const ex: PuzzleExercise = {
    id: p.id, type: 'puzzle', fen: p.fen, line: p.solution, acceptAltMates: true,
    promptKey: 'puzzle.whiteToMove', explainKey: 'puzzle.shown',
  };
  const whiteToMove = p.fen.split(' ')[1] === 'w';

  function resolve(next: ExerciseStatus, fb: PuzzleFeedback) {
    setStatus(next);
    setFeedback(fb);
    setCanContinue(false);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCanContinue(true), 600);
  }
  function log(ok: boolean, outcome:'clean'|'missed'|'assisted'|'revealed') {
    if(recorded.current.has(p.id)) return;
    recorded.current.add(p.id);
    void logPuzzle(p.id,ok,p,{review,outcome}).then((c)=>{setChange(c);if(c){setGain(g=>g+c.delta);if(outcome==="clean" && !review)void recordPuzzleSolved();}});
    // anything not solved on your own comes back in review
    if (outcome!=='clean') { void addPositionCard(p.fen,p.solution,'puzzle');setSaved(true); }
    else if (review) void gradePuzzleCard(p.fen);
  }
  function onRight() {
    const clean = tries === 0 && !helped;
    if(clean) setFirstTry(n=>n+1);
    log(clean,clean?'clean':tries>0?'missed':'assisted');
    playSound(clean?'right':'wrong');
    resolve('solved','right');
  }
  function onWrong(reason?: Why | null) {
    const n = tries + 1;
    setWhy(reason);
    setTries(n);
    setShake((s) => s + 1);
    if (n === 1) { log(false,"missed"); setFeedback('tryAgain'); return; }
    giveUp();
  }
  function giveUp() {
    log(false,tries>0?'missed':'revealed');
    playSound('wrong');
    resolve('revealed', 'answer');
  }
  function next() {
    if (index + 1 >= set.length) { setFinished(true); return; }
    setIndex(index + 1);
    setTries(0);
    setHelped(false);
    setSaved(false);
    setStatus('active');
    setFeedback('none');
    setShake(0);
    setChange(null);
    setCanContinue(false);
  }

  return (
    <div ref={root} className="fit-screen split pz" style={{ ['--chrome' as string]: '300px' }}>
      <header className="lesson-top">
        <button type="button" className="icon-btn" aria-label={t('puzzle.close')} onClick={() => navigate(backTarget(backTo))}><Icon name="close" size={20} /></button>
        <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={set.length} aria-valuenow={index}
          aria-label={t('puzzle.progress', { n: index + 1, total: set.length })}>
          <div className="progress-fill" style={{ width: `${(index / set.length) * 100}%` }} />
        </div>
        <span className="num small muted" aria-hidden="true">{index + 1}/{set.length}</span>
        <span className="pz-mini phone-only"><Icon name="puzzle" size={20} /><b className="num">{stats?.rating ?? '…'}</b></span>
      </header>
      <div className="row-between meta-row wide-only">
        <span className="pz-rate" title={t('puzzle.yourRating', { n: stats?.rating ?? '…' })}><Icon name="puzzle" size={30} /><b className="num">{stats?.rating ?? '…'}</b></span>
        <span className="streak-bar" role="img" aria-label={t('puzzle.streak', { count: stats?.streak ?? 0 })} title={t('puzzle.last10')}>
          {/* your last ten puzzles; beside a single puzzle they would read as its progress */}
          {set.length > 1 && Array.from({ length: 10 }, (_, i) => {
            const r = (stats?.recent ?? [])[i - (10 - (stats?.recent.length ?? 0))];
            return <i key={i} className={r === undefined ? '' : r ? 'ok' : 'miss'} />;
          })}
          <span className="streak-n"><Icon name="flame" days={stats?.streak ?? 0} size={18} /> {stats?.streak ?? 0}</span>
        </span>
      </div>
      {review && <p className="muted small center">{t('overhaul.previouslyMissed')}</p>}
      <PuzzleSays white={whiteToMove} feedback={feedback} said={said} why={why} idea={ideaOf(p.themes)} fen={p.fen} line={p.solution} />
      <Puzzle key={p.id} exercise={ex} status={status} shake={shake} onRight={onRight} onWrong={onWrong} onIllegal={() => setFeedback('illegal')}
        onHint={(hint) => { setHelped(true); setSaid(hint); setFeedback('hint'); }}
        onStep={(reply) => { setSaid(reply); setFeedback('step'); }}
        tools={<Ctl icon="last" label={t('puzzle.showAnswer')} onClick={giveUp} />}
        foot={status === 'active' ? null : (
          <>
            <div className={`explain-panel ${status}`}>
              <p className="rating-change" aria-live="polite">
                {change && <RatingCount from={change.rating - change.delta} to={change.rating} />}
                <a className="muted small" href={p.gameUrl} target="_blank" rel="noreferrer" title={t('puzzle.fromGame')}>{t('rc.puzzle', { p: p.rating })}</a>
              </p>
              {p.themes.some((x) => i18n.exists(`ptheme.${x}`)) && <p className="small px-more"><strong>{t('puzzle.ideas')}</strong> {p.themes.filter((x) => i18n.exists(`ptheme.${x}`)).slice(0, 3).map((x) => t(`ptheme.${x}`)).join(', ')}</p>}
            </div>
            <div className="foot-row">
              <button type="button" className="btn btn-ico" disabled={!canContinue} onClick={next}><Ico name="next" /><span>{index + 1 >= set.length ? t('puzzle.finish') : t('puzzle.next')}</span></button>
              <button type="button" className="btn secondary sq" disabled={saved} aria-label={t(saved ? 'puzzle.saved' : 'puzzle.later')} title={t(saved ? 'puzzle.saved' : 'puzzle.later')} onClick={() => { void addPositionCard(p.fen, p.solution, 'puzzle'); setSaved(true); }}><Ico name={saved ? 'check' : 'addlist'} size={24} /></button>
            </div>
          </>
        )} />
    </div>
  );
}
