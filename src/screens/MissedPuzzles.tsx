import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { TopBack } from '../ui/TopBack';
import { loadMissed } from '../puzzles/missed';
import type { PuzzleItem } from '../puzzles/store';
import { Session } from './PuzzlePlay';

/** Replay the puzzles you got wrong (newest first, up to 30). One solved first try drops off the list. */
export default function MissedPuzzles() {
  const { t } = useTranslation();
  const [set, setSet] = useState<PuzzleItem[] | null>(null);
  const [round, setRound] = useState(0);
  useEffect(() => {
    let live = true;
    void loadMissed().then((m) => live && setSet(m.slice(0, 10)));
    return () => { live = false; };
  }, [round]);
  const title = t('train.missed');
  if (!set) return <div className="fit-screen"><TopBack to="/train" title={title} preview={false} /><p className="muted" role="status">{t('train.loading')}</p></div>;
  if (set.length === 0) {
    return (
      <div className="fit-screen">
        <TopBack to="/train" title={title} preview={false} />
        <div className="card stack center"><h2>{t('train.missed.none')}</h2><p className="muted">{t('train.missed.noneSub')}</p></div>
        <div className="lesson-foot"><Link className="btn" to="/train">{t('puzzle.backTrain')}</Link></div>
      </div>
    );
  }
  return <Session key={round} backTo="/train" backLabel={t('puzzle.backTrain')} title={title} set={set} onMore={() => { setSet(null); setRound((r) => r + 1); }} />;
}
