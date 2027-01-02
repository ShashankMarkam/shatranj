import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { TopBack } from '../ui/TopBack';
import { loadMissed } from '../puzzles/missed';
import type { PuzzleItem } from '../puzzles/store';
import { Session } from './PuzzlePlay';
import { LastBoard } from '../ui/PuzzleSays';
import { Empty } from '../ui/Empty';
import { LoadFailed, Loading } from '../ui/Loading';

/** Replay the puzzles you got wrong (newest first, up to 30). One solved first try drops off the list. */
export default function MissedPuzzles() {
  const { t } = useTranslation();
  const [set, setSet] = useState<PuzzleItem[] | null>(null);
  const [round, setRound] = useState(0);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    void loadMissed().then((m) => live && setSet(m.slice(0, 10)), () => live && setFailed(true));
    return () => { live = false; };
  }, [round]);
  const title = t('train.missed');
  if (failed) return <LoadFailed to="/train" title={title} />;
  if (!set) return <Loading to="/train" title={title} />;
  if (set.length === 0) {
    return (<>
      <LastBoard />
      <div className="fit-screen">
        <TopBack to="/train" title={title} />
        <Empty><h2>{t('train.missed.none')}</h2><p className="muted">{t('train.missed.noneSub')}</p><Link className="btn" to="/train">{t('puzzle.backTrain')}</Link></Empty>
      </div>
    </>);
  }
  return <Session key={round} backTo="/train" backLabel={t('puzzle.backTrain')} title={title} set={set} review onMore={() => { setSet(null); setRound((r) => r + 1); }} />;
}
