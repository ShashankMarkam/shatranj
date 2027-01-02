import { Icon } from '../app/Icon';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { getLesson } from '../content/loadLesson';
import { INTROS, introUnitFor } from '../content/intros';
import { LessonCard, type CardBoard } from './LessonCard';
import { LookFirst } from './LookFirst';
import type { Why } from '../chess/why';
import { hintStages } from '../chess/hints';
import { orientationFor } from '../chess/moves';
import { shouldAutoLook } from '../chess/look';
import { ExerciseView } from '../chess/exercise/ExerciseView';
import type { ExerciseStatus } from '../chess/exercise/shared';
import type { Exercise } from '../chess/exercise/types';
import { useFitBoard } from '../ui/useFitBoard';
import { lessonXp } from '../progress/xp';
import { recordLesson } from '../progress/recordLesson';
import { addMissed, unitOfLesson } from '../review/queue';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../progress/db';
import { Explained } from '../ui/Explained';
import { useStory } from '../ui/PuzzleSays';
import { HintBtn } from '../ui/bits';
import { Bubble } from '../ui/Stage';
import { Ctl } from './gameParts';
import { Ico } from '../ui/Ico';
import { LeaveGuard } from '../ui/LeaveGuard';

const MIN_EXPLAIN_MS = 1200;

type Feedback = 'none' | 'right' | 'tryAgain' | 'answer' | 'illegal';

interface QueueItem {
  ex: Exercise;
  copy: boolean; // a re-queued copy of a missed exercise; never re-queued again
}

export interface LessonResult {
  lessonId: string;
  xp: number;
  mistakes: number;
  perfect: boolean;
  replay?: boolean;
  newStamps?: string[];
  goalJustMet?: boolean;
  unitDone?: string;
  unlocked?: string;
  levelBadge?: number;
}

export default function Lesson() {
  const { lessonId = '' } = useParams();
  const lesson = getLesson(lessonId);
  const { t } = useTranslation();
  const [seen, setSeen] = useState('');
  // The exercise card is for the first time through a lesson; 0 until the database answers, so a blocked database still shows it
  const finishedBefore = useLiveQuery(() => db.progress.where('lessonId').equals(lessonId).count(), [lessonId], 0);

  if (!lesson) {
    return (
      <section className="stack">
        <h1>{t('screen.lesson.loadError')}</h1>
        <Link className="btn secondary" to="/">{t('screen.lesson.back')}</Link>
      </section>
    );
  }
  const start = (
    <button type="button" className="btn btn-ico" autoFocus onClick={() => setSeen(lesson.id)}><Ico name="next" /><span>{t('intro.start')}</span></button>
  );
  const first = lesson.exercises[0];
  const total = lesson.exercises.length;
  const unit = introUnitFor(lesson.id);
  // one card at most: the unit's idea before its first lesson, otherwise the idea of the first exercise
  if (seen !== lesson.id && unit) return <LessonCard title={t(`unit.${unit}.title`)} text={t(`intro.${unit}`)} board={INTROS[unit]} done={0} total={total}>{start}</LessonCard>;
  if (seen !== lesson.id && finishedBefore === 0 && first) {
    const board: CardBoard = { fen: first.fen, orientation: orientationFor(first.fen), highlights: first.type === 'tapSquare' && first.fromSquare ? { [first.fromSquare]: ['selected'] } : {} };
    return <LessonCard title={t(lesson.titleKey)} text={t(first.type === 'puzzle' ? `recap.${unitOfLesson(lesson.id)}` : first.hintKey ?? first.promptKey)} board={board} done={0} total={total}>{start}</LessonCard>;
  }
  return <LessonPlayer key={lesson.id} lessonId={lesson.id} exercises={lesson.exercises} titleKey={lesson.titleKey} />;
}

function LessonPlayer({ lessonId, exercises, titleKey }: { lessonId: string; exercises: Exercise[]; titleKey: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [queue, setQueue] = useState<QueueItem[]>(() => exercises.map((ex) => ({ ex, copy: false })));
  const [index, setIndex] = useState(0);
  const [tries, setTries] = useState(0);
  const [status, setStatus] = useState<ExerciseStatus>('active');
  const [feedback, setFeedback] = useState<Feedback>('none');
  // Together with Sheru: the first exercise starts with Sheru's help already open (the piece to move, when it has one)
  const [hintsShown, setHintsShown] = useState(() => Math.min(2, hintStages(exercises[0]).length));
  const [why, setWhy] = useState<Why | null>(null);
  const [canContinue, setCanContinue] = useState(false);
  const [missed, setMissed] = useState<Set<string>>(new Set());
  const [shake, setShake] = useState(0);
  const [lookOpen, setLookOpen] = useState(() => shouldAutoLook(lessonId, exercises[0]));
  const shownAt = useRef(0);
  const [rushed, setRushed] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const root = useRef<HTMLDivElement>(null);
  useFitBoard(root);
  useEffect(() => { shownAt.current = Date.now(); }, []);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const item = queue[index];
  const ex = item.ex;

  function resolve(next: ExerciseStatus, fb: Feedback) {
    setStatus(next);
    setFeedback(fb);
    setCanContinue(false);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCanContinue(true), MIN_EXPLAIN_MS);
  }

  function onRight() {
    resolve('solved', 'right');
  }

  function onWrong(reason?: Why | null) {
    const n = tries + 1;
    setTries(n);
    setWhy(reason ?? null);
    if (Date.now() - shownAt.current < 3000) setRushed(true);
    setShake((s) => s + 1);
    if (n === 1) {
      setFeedback('tryAgain');
      setHintsShown((h) => Math.max(h, 1));
      return;
    }
    // Second wrong try: show the answer, count a mistake, re-queue a copy once.
    resolve('revealed', 'answer');
    if (!item.copy) {
      setMissed((m) => new Set(m).add(ex.id));
      void addMissed({ ...ex, id: `${lessonId}-${ex.id}` }, unitOfLesson(lessonId)); // e1, e2… repeat in every lesson
      setQueue((q) => [...q, { ex, copy: true }]);
    }
  }

  function onIllegal() {
    setFeedback('illegal');
  }

  function next() {
    if (index + 1 >= queue.length) {
      const mistakes = missed.size;
      const base: LessonResult = { lessonId, mistakes, perfect: mistakes === 0, xp: lessonXp(mistakes === 0) };
      void recordLesson(lessonId, mistakes).then((rec) => {
        const result: LessonResult = { ...base, xp: rec.xp > 0 ? rec.xp : base.xp, replay: rec.replay, newStamps: rec.newStamps, goalJustMet: rec.goalJustMet, unitDone: rec.unitDone, unlocked: rec.unlocked, levelBadge: rec.levelBadge };
        navigate(`/lesson/${lessonId}/done`, { replace: true, state: result });
      });
      return;
    }
    setIndex(index + 1);
    setTries(0);
    setStatus('active');
    setFeedback('none');
    setHintsShown(0);
    setWhy(null);
    setRushed(false);
    shownAt.current = Date.now();
    setCanContinue(false);
    setShake(0);
  }

  const story = useStory();
  const stages = hintStages(ex);
  const whyText = why ? t(`why.${why.kind}`, { piece: why.piece ? t(`piece.${why.piece}`) : '', attacker: why.attacker ? t(`piece.${why.attacker}`) : '', square: why.square ?? '' }) : '';
  const done = index + (status === 'active' ? 0 : 1);
  const feedbackText = {
    none: '',
    right: t('screen.lesson.right'),
    tryAgain: t('screen.lesson.tryAgain'),
    answer: item.copy ? t('screen.lesson.answerShownAgain') : t('screen.lesson.answerShown'),
    illegal: t('screen.lesson.illegal'),
  }[feedback];

  const looks = ex.type === 'makeMove' || ex.type === 'whichIsBetter';
  return (
    <div className="lesson split board-first" ref={root}>
      <header className="lesson-top">
        <button type="button" className="icon-btn" aria-label={t('screen.lesson.close')} onClick={() => navigate('/learn')}>
          <Icon name="close" size={20} />
        </button>
        <div
          className="progress"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={queue.length}
          aria-valuenow={done}
          aria-label={t('screen.lesson.progress', { done, total: queue.length })}
        >
          <div className="progress-fill" style={{ width: `${(done / queue.length) * 100}%` }} />
        </div>
        <span className="num small muted" aria-hidden="true">{Math.min(index + 1, queue.length)}/{queue.length}</span>
      </header>

      <h1 className="visually-hidden">{t(titleKey)}</h1>
      <div className="ls-meta wide-only">
        <p className="eyebrow">{t(titleKey)} · {item.copy ? t('lesson.again') : index === 0 ? t('lesson.together') : t('lesson.you')}</p>
      </div>
      <div className="prompt ask" aria-live="polite">
        <Bubble><p className={feedback === 'none' ? undefined : 'said'}>{feedbackText && <strong className={`fb-${feedback}`}>{feedbackText} </strong>}{status === 'active' ? (ex.type === 'tapSquare' ? t(ex.promptKey) : <Explained text={t(ex.promptKey)} />) : <Explained text={`${ex.type === 'puzzle' ? story(ex.fen, ex.line) : ''} ${t(ex.explainKey)}`.trim()} />}</p></Bubble>
      </div>

      <ExerciseView
        key={index}
        exercise={ex}
        status={status}
        shake={shake}
        onRight={onRight}
        onWrong={onWrong}
        onIllegal={onIllegal}
      />

      <div className="lesson-foot">
        {status === 'active' && (whyText || (hintsShown > 0 && stages.length > 0)) && (
          <p className="hint small" aria-live="polite">{whyText && hintsShown < 2 ? whyText : <Explained text={t(stages[hintsShown - 1].key, { ...stages[hintsShown - 1].params, piece: t(`piece.${stages[hintsShown - 1].params?.piece ?? 'p'}`) })} />}</p>
        )}
        {status === 'active' && (looks || hintsShown < stages.length) && (
          <div className="btn-row px-tools">
            {hintsShown < stages.length && <HintBtn label={hintsShown === 0 ? t('screen.lesson.hint') : t('hint.more')} onClick={() => setHintsShown(hintsShown + 1)} />}
            {looks && <Ctl icon="eye" label={t('look.button')} onClick={() => setLookOpen(true)} />}
          </div>
        )}

        {status === 'revealed' && !(ex.type === 'tapSquare' && ex.kind === 'custom') && <div className="explain-panel revealed"><p className="muted">{t(rushed && looks ? 'habit.rushing' : `habit.${ex.type}`)}</p></div>}
        {status !== 'active' && (
          <button type="button" className="btn btn-ico" disabled={!canContinue} onClick={next}><Ico name="next" /><span>{t('screen.lesson.continue')}</span></button>
        )}
      </div>

      {lookOpen && <LookFirst fen={ex.fen} onClose={() => setLookOpen(false)} />}

      <LeaveGuard when={index > 0 || status !== 'active'} allow={`/lesson/${lessonId}/done`} title={t('screen.lesson.quitTitle')} body={t('screen.lesson.quitBody')} stay={t('screen.lesson.quitCancel')} leave={t('screen.lesson.quitConfirm')} />
    </div>
  );
}
