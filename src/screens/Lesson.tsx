import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { getLesson } from '../content/loadLesson';
import { introUnitFor } from '../content/intros';
import { LessonIntro } from './LessonIntro';
import { LookFirst } from './LookFirst';
import type { Why } from '../chess/why';
import { hintStages } from '../chess/hints';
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
import { LessonWatch } from './LessonWatch';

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
  const [introSeen, setIntroSeen] = useState('');
  const [watchSeen, setWatchSeen] = useState('');
  // Watch is for the first time through a lesson; 0 until the database answers, so a blocked database still shows it
  const finishedBefore = useLiveQuery(() => db.progress.where('lessonId').equals(lessonId).count(), [lessonId], 0);

  if (!lesson) {
    return (
      <section className="stack">
        <h1>{t('screen.lesson.loadError')}</h1>
        <Link className="btn secondary" to="/">{t('screen.lesson.back')}</Link>
      </section>
    );
  }
  const unit = introUnitFor(lesson.id);
  if (unit && introSeen !== lesson.id) return <LessonIntro unit={unit} onStart={() => setIntroSeen(lesson.id)} />;
  if (finishedBefore === 0 && watchSeen !== lesson.id && lesson.exercises[0]) return <LessonWatch ex={lesson.exercises[0]} titleKey={lesson.titleKey} total={lesson.exercises.length} onStart={() => setWatchSeen(lesson.id)} />;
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
  const [quitOpen, setQuitOpen] = useState(false);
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
      void addMissed(ex, unitOfLesson(lessonId));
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

  return (
    <div className="lesson split" ref={root}>
      <header className="lesson-top">
        <button type="button" className="icon-btn" aria-label={t('screen.lesson.close')} onClick={() => setQuitOpen(true)}>
          ✕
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
      </header>

      <h1 className="visually-hidden">{t(titleKey)}</h1>
      <p className="prompt"><Explained text={t(ex.promptKey)} /></p>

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
        {status === 'active' && (
          <div className={`feedback fb-${feedback}`} aria-live="polite">
            {feedback === 'tryAgain' && <span aria-hidden="true">✗ </span>}
            {feedbackText}
            {feedback === 'tryAgain' && whyText && <span> {whyText}</span>}
          </div>
        )}

        {status === 'active' && stages.length > 0 && (
          <>
            {hintsShown > 0 && (
              <p className="hint">
                <span className="hint-tag">{index === 0 && !item.copy ? t('watch.together') : t('screen.lesson.hint')}</span>
                <Explained text={t(stages[hintsShown - 1].key, { ...stages[hintsShown - 1].params, piece: t(`piece.${stages[hintsShown - 1].params?.piece ?? 'p'}`) })} />
              </p>
            )}
            {hintsShown < stages.length && (
              <button type="button" className="btn secondary" onClick={() => setHintsShown(hintsShown + 1)}>
                {hintsShown === 0 ? t('screen.lesson.hint') : t('hint.more')}
              </button>
            )}
          </>
        )}

        {status === 'active' && (ex.type === 'makeMove' || ex.type === 'whichIsBetter') && (
          <button type="button" className="btn secondary" onClick={() => setLookOpen(true)}>
            {t('look.button')}
          </button>
        )}

        {status !== 'active' && (
          <div className={`explain-panel ${status}`}>
            <div className={`feedback fb-${feedback}`} aria-live="polite">
              <span aria-hidden="true">{feedback === 'right' ? '✓ ' : '✗ '}</span>
              {feedbackText}
            </div>
            <p><Explained text={t(ex.explainKey)} /></p>
            {status === 'revealed' && <p className="muted">{t(rushed ? 'habit.rushing' : `habit.${ex.type}`)}</p>}
            <button type="button" className="btn" disabled={!canContinue} onClick={next}>
              {t('screen.lesson.continue')}
            </button>
          </div>
        )}
      </div>

      {lookOpen && <LookFirst fen={ex.fen} onClose={() => setLookOpen(false)} />}

      {quitOpen && (
        <div className="dialog-backdrop">
          <div className="dialog card stack" role="alertdialog" aria-modal="true" aria-labelledby="quit-title" aria-describedby="quit-body">
            <h2 id="quit-title">{t('screen.lesson.quitTitle')}</h2>
            <p id="quit-body">{t('screen.lesson.quitBody')}</p>
            <button type="button" className="btn" autoFocus onClick={() => setQuitOpen(false)}>
              {t('screen.lesson.quitCancel')}
            </button>
            <button type="button" className="btn secondary" onClick={() => navigate('/')}>
              {t('screen.lesson.quitConfirm')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
