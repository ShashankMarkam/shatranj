import { Icon } from '../app/Icon';
import { Ctl } from './gameParts';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Puzzle } from '../chess/exercise/Puzzle';
import type { ExerciseStatus } from '../chess/exercise/shared';
import type { PuzzleExercise } from '../chess/exercise/types';
import { useFitBoard } from '../ui/useFitBoard';
import { TopBack } from '../ui/TopBack';
import { Empty } from '../ui/Empty';
import { Ico } from '../ui/Ico';
import { dueCards, isSource, recordReview, saveGrade, clearMissed, type ReviewCard } from '../review/queue';
import { playSound } from '../sound/sound';
import { Finish } from '../ui/Finish';
import { StampArt } from '../stamps/StampArt';
import { LastBoard, PuzzleSays, type PuzzleFeedback } from '../ui/PuzzleSays';
import type { Why } from '../chess/why';
import { Loading } from '../ui/Loading';


/** Review: the things you got wrong in lessons, back for another look. Each card says which unit it came from. */
export default function Review() {
  const { t } = useTranslation();
  const [set, setSet] = useState<ReviewCard[] | null>(null);
  const [round, setRound] = useState(0);
  const [failed,setFailed]=useState(false);
  useEffect(() => {
    let live = true;
    void dueCards().then((c) => {if(live){setSet(c);setFailed(false);}},()=>{if(live)setFailed(true);});
    return () => { live = false; };
  }, [round]);
  const title = t('review.title');
  if(failed) return <div className="pg"><TopBack to="/train" title={title}/><p role="alert">{t('train.loadError')}</p><button className="btn" onClick={()=>{setFailed(false);setRound(r=>r+1);}}>{t('train.retry')}</button></div>;
  if (!set) return <Loading to="/train" title={title} />;
  if (set.length === 0) {
    return (
      <div className="fit-screen">
        <TopBack to="/train" title={title} />
        <Empty><h2>{t('review.none')}</h2><p className="muted">{t('review.noneSub')}</p><Link className="btn btn-ico" to="/learn"><Ico name="book" /><span>{t('review.toLearn')}</span></Link></Empty>
      </div>
    );
  }
  return <Cards key={round} set={set} onMore={() => { setSet(null); setRound((r) => r + 1); }} />;
}

function Cards({ set, onMore }: { set: ReviewCard[]; onMore: () => void }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [index, setIndex] = useState(0);
  const [tries, setTries] = useState(0);
  const [helped,setHelped]=useState(false);
  const [status, setStatus] = useState<ExerciseStatus>('active');
  const [feedback, setFeedback] = useState<PuzzleFeedback>('none');
  const [said, setSaid] = useState(''); // the hint, or the other side's reply
  const [shake, setShake] = useState(0);
  const [why, setWhy] = useState<Why | null>();
  const [canContinue, setCanContinue] = useState(false);
  const [clean, setClean] = useState(0);
  const [finished, setFinished] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const root = useRef<HTMLDivElement>(null);
  useFitBoard(root);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  if (finished) {
    return (<>
      <LastBoard fen={set[index].fen} line={set[index].line} />
      <Finish
        art={<StampArt id="end-puzzle" earned size={120} thump />}
        title={t('review.doneTitle')}
        big={<>{clean}<span className="muted">/{set.length}</span></>}
        back={{ to: '/train', label: t('puzzle.backTrain') }}
      >
        <button type="button" className="btn btn-ico" onClick={onMore}><Ico name="next" /><span>{t('review.more')}</span></button>
      </Finish>
    </>);
  }

  const card = set[index];
  const ex: PuzzleExercise = { id: card.id, type: 'puzzle', fen: card.fen, line: card.line, acceptAltMates: true, promptKey: 'puzzle.whiteToMove', explainKey: 'puzzle.shown' };
  const whiteToMove = card.fen.split(' ')[1] === 'w';

  function resolve(next: ExerciseStatus, fb: PuzzleFeedback) {
    setStatus(next);
    setFeedback(fb);
    setCanContinue(false);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCanContinue(true), 600);
  }
  function onRight() {
    if (tries === 0 && !helped) setClean((n) => n + 1);
    void saveGrade(card, tries+(helped?1:0)).then(recordReview);
    if (tries === 0 && !helped && card.unitId === 'puzzle') void clearMissed(card);
    playSound(tries === 0 ? 'right' : 'wrong');
    resolve('solved', 'right');
  }
  function onWrong(reason?: Why | null) {
    const n = tries + 1;
    setWhy(reason);
    setTries(n);
    setShake((s) => s + 1);
    if (n === 1) { setFeedback('tryAgain'); return; }
    reveal();
  }
  function reveal() {
    void saveGrade(card, 3); // shown the answer: it starts again, and does not count as a review
    playSound('wrong');
    resolve('revealed', 'answer');
  }
  function next() {
    if (index + 1 >= set.length) { setFinished(true); return; }
    setIndex(index + 1);
    setTries(0); setHelped(false);
    setStatus('active');
    setFeedback('none');
    setShake(0);
    setCanContinue(false);
  }

  return (
    <div ref={root} className="fit-screen split pz" style={{ ['--chrome' as string]: '300px' }}>
      <header className="lesson-top">
        <button type="button" className="icon-btn" aria-label={t('puzzle.close')} onClick={() => navigate('/train')}><Icon name="close" size={20} /></button>
        <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={set.length} aria-valuenow={index} aria-label={t('puzzle.progress', { n: index + 1, total: set.length })}>
          <div className="progress-fill" style={{ width: `${(index / set.length) * 100}%` }} />
        </div>
        <span className="num small muted" aria-hidden="true">{index + 1}/{set.length}</span>
      </header>
      <div className="row-between meta-row wide-only">
        <span className="eyebrow">{isSource(card.unitId) ? t(`review.from.${card.unitId}`) : t('review.from', { unit: t(`unit.${card.unitId}.title`) })}</span>
        <span className="muted small">{card.lapses > 0 ? t('review.again', { count: card.lapses }) : t('review.first')}</span>
      </div>
      <PuzzleSays white={whiteToMove} feedback={feedback} said={said} why={why} fen={card.fen} line={card.line} />
      <Puzzle key={card.id} exercise={ex} status={status} shake={shake} onRight={onRight} onWrong={onWrong} onIllegal={() => setFeedback('illegal')}
        onHint={(hint) => { setHelped(true); setTries((n) => Math.max(1, n)); setSaid(hint); setFeedback('hint'); }}
        onStep={(reply) => { setSaid(reply); setFeedback('step'); }}
        tools={<Ctl icon="last" label={t('puzzle.showAnswer')} onClick={reveal} />}
        look={false}
        foot={status === 'active' ? (
          <p className="muted small px-more" style={{ margin: 0 }}>{t('rv.how')}</p>
        ) : (
          <>
            <div className={`explain-panel ${status}`}>
              <p>{t(`review.tip.${feedback === 'right' ? 'right' : 'wrong'}`)}</p>
            </div>
            <button type="button" className="btn btn-ico" disabled={!canContinue} onClick={next}><Ico name="next" /><span>{index + 1 >= set.length ? t('puzzle.finish') : t('puzzle.next')}</span></button>
          </>
        )} />
    </div>
  );
}
