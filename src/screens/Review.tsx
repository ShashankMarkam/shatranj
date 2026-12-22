import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Puzzle } from '../chess/exercise/Puzzle';
import type { ExerciseStatus } from '../chess/exercise/shared';
import type { PuzzleExercise } from '../chess/exercise/types';
import { TopBack } from '../ui/TopBack';
import { Empty } from '../ui/Empty';
import { Sheru } from '../ui/Sheru';
import { dueCards, isSource, recordReview, saveGrade, type ReviewCard } from '../review/queue';
import { playSound } from '../sound/sound';

type Feedback = 'none' | 'tryAgain' | 'right' | 'answer' | 'illegal';

/** Review: the things you got wrong in lessons, back for another look. Each card says which unit it came from. */
export default function Review() {
  const { t } = useTranslation();
  const [set, setSet] = useState<ReviewCard[] | null>(null);
  const [round, setRound] = useState(0);
  useEffect(() => {
    let live = true;
    void dueCards().then((c) => live && setSet(c));
    return () => { live = false; };
  }, [round]);
  const title = t('review.title');
  if (!set) return <div className="fit-screen"><TopBack to="/train" title={title} /><p className="muted" role="status">{t('train.loading')}</p></div>;
  if (set.length === 0) {
    return (
      <div className="fit-screen">
        <TopBack to="/train" title={title} />
        <Empty pose="happy"><h2>{t('review.none')}</h2><p className="muted">{t('review.noneSub')}</p></Empty>
        <div className="lesson-foot"><Link className="btn" to="/learn">{t('review.toLearn')}</Link></div>
      </div>
    );
  }
  return <Cards key={round} set={set} title={title} onMore={() => { setSet(null); setRound((r) => r + 1); }} />;
}

function Cards({ set, title, onMore }: { set: ReviewCard[]; title: string; onMore: () => void }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [index, setIndex] = useState(0);
  const [tries, setTries] = useState(0);
  const [status, setStatus] = useState<ExerciseStatus>('active');
  const [feedback, setFeedback] = useState<Feedback>('none');
  const [shake, setShake] = useState(0);
  const [canContinue, setCanContinue] = useState(false);
  const [clean, setClean] = useState(0);
  const [finished, setFinished] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  if (finished) {
    return (
      <div className="cv" style={{ padding: '24px 16px 0', gap: 14, textAlign: 'center', alignItems: 'center' }}>
        <p className="eyebrow">{title}</p>
        <h1 className="display">{t('review.doneTitle')}</h1>
        <p className="rating-big">{clean}<span className="muted" style={{ fontSize: 28 }}>/{set.length}</span></p>
        <p className="muted" style={{ margin: 0 }}>{t('review.doneScore', { ok: clean, total: set.length })}</p>
        {clean < set.length && <p className="small muted" style={{ margin: 0 }}>{t('rv.misses', { count: set.length - clean })}</p>}
        <div className="stack cv-foot" style={{ marginTop: 'auto', width: '100%' }}>
          <button type="button" className="btn" onClick={onMore}>{t('review.more')}</button>
          <Link className="btn secondary" to="/train">{t('puzzle.backTrain')}</Link>
        </div>
      </div>
    );
  }

  const card = set[index];
  const ex: PuzzleExercise = { id: card.id, type: 'puzzle', fen: card.fen, line: card.line, acceptAltMates: true, promptKey: 'puzzle.whiteToMove', explainKey: 'puzzle.shown' };
  const whiteToMove = card.fen.split(' ')[1] === 'w';

  function resolve(next: ExerciseStatus, fb: Feedback) {
    setStatus(next);
    setFeedback(fb);
    setCanContinue(false);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCanContinue(true), 600);
  }
  function onRight() {
    if (tries === 0) setClean((n) => n + 1);
    void saveGrade(card, tries).then(recordReview);
    playSound(tries === 0 ? 'right' : 'wrong');
    resolve('solved', 'right');
  }
  function onWrong() {
    const n = tries + 1;
    setTries(n);
    setShake((s) => s + 1);
    if (n === 1) { setFeedback('tryAgain'); return; }
    void saveGrade(card, 2).then(recordReview);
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
    setCanContinue(false);
  }
  const text = { none: '', tryAgain: t('puzzle.tryAgain'), right: t('puzzle.right'), answer: t('puzzle.shown'), illegal: t('puzzle.illegal') }[feedback];

  return (
    <div className="fit-screen split" style={{ ['--chrome' as string]: '345px' }}>
      <header className="lesson-top">
        <button type="button" className="icon-btn" aria-label={t('puzzle.close')} onClick={() => navigate('/train')}>✕</button>
        <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={set.length} aria-valuenow={index} aria-label={t('puzzle.progress', { n: index + 1, total: set.length })}>
          <div className="progress-fill" style={{ width: `${(index / set.length) * 100}%` }} />
        </div>
      </header>
      <div className="row-between meta-row">
        <span className="eyebrow">{isSource(card.unitId) ? t(`review.from.${card.unitId}`) : t('review.from', { unit: t(`unit.${card.unitId}.title`) })}</span>
        <span className="muted small">{card.lapses > 0 ? t('review.again', { count: card.lapses }) : t('review.first')}</span>
      </div>
      <h1 className="prompt">{t(whiteToMove ? 'puzzle.whiteToMove' : 'puzzle.blackToMove')}</h1>
      <Puzzle key={card.id} exercise={ex} status={status} shake={shake} onRight={onRight} onWrong={onWrong} onIllegal={() => setFeedback('illegal')} />
      <div className="lesson-foot">
        {status === 'active' ? (
          <div className={`feedback fb-${feedback}`} aria-live="polite">{feedback === 'tryAgain' && <span aria-hidden="true">✗ </span>}{text}</div>
        ) : (
          <div className={`explain-panel ${status}`}>
            <div className={`feedback fb-${feedback}`} aria-live="polite"><span aria-hidden="true">{feedback === 'right' ? '✓ ' : '✗ '}</span>{text}</div>
            <div className="row-between"><Sheru pose={feedback === 'right' ? 'happy' : 'thoughtful'} size={44} /><p className="muted small">{t(`review.tip.${feedback === 'right' ? 'right' : 'wrong'}`)}</p></div>
            <button type="button" className="btn" disabled={!canContinue} onClick={next}>{index + 1 >= set.length ? t('puzzle.finish') : t('puzzle.next')}</button>
          </div>
        )}
      </div>
    </div>
  );
}
