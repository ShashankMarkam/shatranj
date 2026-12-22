import { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { TopBack } from '../ui/TopBack';
import { loadPlacement, pickSession, solvedIds, type PuzzleItem } from '../puzzles/store';
import { Session } from './PuzzlePlay';

/** Practice puzzles for one level, drawn from that level's placement puzzles. */
export default function LevelPractice() {
  const { level = '1' } = useParams();
  const { t } = useTranslation();
  const [set, setSet] = useState<PuzzleItem[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [round, setRound] = useState(0);
  const title = t('learn.level', { n: level });

  useEffect(() => {
    let live = true;
    Promise.all([loadPlacement(), solvedIds()])
      .then(([pool, solved]) => { if (live) setSet(pickSession(pool[Number(level)] ?? [], solved)); })
      .catch(() => live && setFailed(true));
    return () => { live = false; };
  }, [level, attempt, round]);

  if (failed) {
    return (
      <div className="fit-screen">
        <TopBack to="/learn" title={title} />
        <div className="card stack">
          <p>{t('train.loadError')}</p>
          <button type="button" className="btn secondary" onClick={() => { setFailed(false); setAttempt((a) => a + 1); }}>{t('train.retry')}</button>
        </div>
      </div>
    );
  }
  if (!set) {
    return <div className="fit-screen"><TopBack to="/learn" title={title} /><p className="muted" role="status">{t('train.loading')}</p></div>;
  }
  return <Session key={`${level}-${round}`} backTo="/learn" backLabel={t('puzzle.backLearn')} title={title} set={set} onMore={() => { setSet(null); setRound((r) => r + 1); }} />;
}
