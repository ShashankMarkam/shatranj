import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useLiveQuery } from 'dexie-react-hooks';
import { ExerciseView } from '../chess/exercise/ExerciseView';
import type { ExerciseStatus } from '../chess/exercise/shared';
import type { Exercise } from '../chess/exercise/types';
import { Icon } from '../app/Icon';
import { TopBack } from '../ui/TopBack';
import { findUnit } from '../content/levels';
import { getLesson } from '../content/loadLesson';
import { loadPlacement } from '../puzzles/store';
import { loadPath } from '../progress/facts';
import { buildUnitTest, passMark, scoreTest, TEST_SIZE, type TestPuzzle } from '../progress/unitTest';
import { recordUnitTest, type TestRecorded } from '../progress/recordUnitTest';

type Feedback = 'none' | 'right' | 'tryAgain' | 'answer' | 'illegal';

/** Unit test (10 questions, pass at 8) or, from a locked unit, a test-out. Only first-try answers count. */
export default function UnitTest() {
  const { t } = useTranslation();
  const { unitId = '' } = useParams();
  const unit = findUnit(unitId);
  const path = useLiveQuery(loadPath, []);
  const [questions, setQuestions] = useState<Exercise[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [round, setRound] = useState(0);
  if (!unit) return <section className="stack"><h1>{t('screen.lesson.loadError')}</h1><Link className="btn secondary" to="/learn">{t('common.back')}</Link></section>;
  const testOut = path?.statuses.get(unit.id) === 'locked';

  async function start() {
    if (!unit) return;
    setBusy(true);
    setLoadError(false);
    const lessonExercises = unit.lessonIds.flatMap((id) => getLesson(id)?.exercises ?? []);
    let pool: TestPuzzle[] = [];
    try {
      const all = (await loadPlacement())[unit.level] ?? [];
      const themed = all.filter((p) => p.themes.some((th) => unit.practiceThemes.includes(th)));
      pool = themed.length >= TEST_SIZE ? themed : all;
    } catch {
      /* offline and nothing cached: use the lesson questions alone */
    }
    const built = buildUnitTest(lessonExercises, pool);
    setBusy(false);
    if (!built.length) return setLoadError(true);
    setRound((n) => n + 1);
    setQuestions(built);
  }

  if (questions) {
    return <Runner key={round} unitId={unit.id} questions={questions} testOut={testOut} onAgain={() => { setQuestions(null); void start(); }} />;
  }
  return (
    <div className="stack">
      <TopBack to="/learn" title={t(testOut ? 'learn.testOut' : 'utest.title')} preview={false} />
      <div className="card center stack">
        <Icon name="kalash" size={64} />
        <h2>{t(unit.titleKey)}</h2>
        <p className="muted">{t('utest.rules', { total: TEST_SIZE, pass: passMark(TEST_SIZE) })}</p>
        {testOut && <p className="muted small">{t('utest.testOutNote')}</p>}
        {loadError && <p className="status bad" role="status">{t('utest.loadFail')}</p>}
      </div>
      <button type="button" className="btn" disabled={busy || !path} onClick={() => void start()}>{busy ? t('utest.loading') : t('utest.start')}</button>
      <Link className="btn secondary" to="/learn">{t('common.back')}</Link>
    </div>
  );
}

function Runner({ unitId, questions, testOut, onAgain }: { unitId: string; questions: Exercise[]; testOut: boolean; onAgain: () => void }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [index, setIndex] = useState(0);
  const [tries, setTries] = useState(0);
  const [status, setStatus] = useState<ExerciseStatus>('active');
  const [feedback, setFeedback] = useState<Feedback>('none');
  const [shake, setShake] = useState(0);
  const [firstTry, setFirstTry] = useState<boolean[]>([]);
  const [result, setResult] = useState<(TestRecorded & { score: number; total: number; passed: boolean }) | null>(null);
  const [missed, setMissed] = useState(false);
  const ex = questions[index];
  const unit = findUnit(unitId)!;

  function onRight() {
    setStatus('solved');
    setFeedback('right');
    if (tries > 0) setMissed(true);
  }
  function onWrong() {
    const n = tries + 1;
    setTries(n);
    setShake((s) => s + 1);
    setMissed(true);
    if (n === 1) return setFeedback('tryAgain');
    setStatus('revealed');
    setFeedback('answer');
  }

  async function next() {
    const answers = [...firstTry, !missed];
    if (index + 1 < questions.length) {
      setFirstTry(answers);
      setIndex(index + 1);
      setTries(0);
      setStatus('active');
      setFeedback('none');
      setShake(0);
      setMissed(false);
      return;
    }
    const scored = scoreTest(answers);
    const rec = await recordUnitTest(unitId, scored.score, scored.passed, testOut);
    setResult({ ...rec, ...scored });
  }

  if (result) {
    return (
      <section className="stack complete">
        <div className="stamp" aria-hidden="true"><Icon name={result.passed ? 'kalash' : 'lock'} size={60} width={2.6} draw /></div>
        <h1 className="center">{t(result.passed ? 'utest.passed' : 'utest.failed')}</h1>
        <div className="card stack center">
          <p className="xp-big">{t('utest.score', { score: result.score, total: result.total })}</p>
          {!result.passed && <p className="muted">{t('utest.need', { pass: passMark(result.total) })}</p>}
          {result.xp > 0 && <p>{t('screen.lessonComplete.xp', { xp: result.xp })}</p>}
          {result.unitDone && <p>✓ {t('utest.unitDone')}</p>}
          {result.unlocked && <p>{t('utest.unlocked', { name: t(findUnit(result.unlocked)?.titleKey ?? '') })}</p>}
          {result.levelBadge && <p>★ {t('utest.levelBadge', { n: result.levelBadge })}</p>}
        </div>
        <div className="lesson-foot">
          {!result.passed && <button type="button" className="btn" onClick={onAgain}>{t('utest.retry')}</button>}
          <Link className={`btn${result.passed ? '' : ' secondary'}`} to="/learn">{t('screen.lessonComplete.backToPath')}</Link>
        </div>
      </section>
    );
  }

  const done = index + (status === 'active' ? 0 : 1);
  const text = { none: '', right: t('screen.lesson.right'), tryAgain: t('screen.lesson.tryAgain'), answer: t('screen.lesson.answerShown'), illegal: t('screen.lesson.illegal') }[feedback];
  return (
    <div className="lesson split">
      <header className="lesson-top">
        <button type="button" className="icon-btn" aria-label={t('screen.lesson.close')} onClick={() => navigate('/learn')}>✕</button>
        <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={questions.length} aria-valuenow={done} aria-label={t('utest.question', { n: index + 1, total: questions.length })}>
          <div className="progress-fill" style={{ width: `${(done / questions.length) * 100}%` }} />
        </div>
      </header>
      <h1 className="visually-hidden">{t(unit.titleKey)}</h1>
      <p className="prompt">{t(ex.promptKey)}</p>
      <ExerciseView key={index} exercise={ex} status={status} shake={shake} onRight={onRight} onWrong={onWrong} onIllegal={() => setFeedback('illegal')} />
      <div className="lesson-foot">
        {status === 'active' && <div className={`feedback fb-${feedback}`} aria-live="polite">{feedback === 'tryAgain' && <span aria-hidden="true">✗ </span>}{text || t('utest.question', { n: index + 1, total: questions.length })}</div>}
        {status !== 'active' && (
          <div className={`explain-panel ${status}`}>
            <div className={`feedback fb-${feedback}`} aria-live="polite"><span aria-hidden="true">{feedback === 'right' && !missed ? '✓ ' : '✗ '}</span>{feedback === 'right' && missed ? t('utest.rightLate') : text}</div>
            <button type="button" className="btn" onClick={() => void next()}>{index + 1 < questions.length ? t('screen.lesson.continue') : t('utest.finish')}</button>
          </div>
        )}
      </div>
    </div>
  );
}
