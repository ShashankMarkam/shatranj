import { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { loadPlacement, pickSession, seenIds, type PuzzleItem } from '../puzzles/store';
import { Session } from './PuzzlePlay';
import { LoadFailed, Loading } from '../ui/Loading';

/** Practice puzzles for one level, drawn from that level's placement puzzles. */
export default function LevelPractice() {
  const { level = '1' } = useParams();
  return <LevelRun key={level} level={level} />;
}

function LevelRun({ level }: { level: string }) {
  const { t } = useTranslation();
  const [set, setSet] = useState<PuzzleItem[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [round, setRound] = useState(0);
  const title = t('learn.level', { n: level });

  useEffect(() => {
    let live = true;
    Promise.all([loadPlacement(), seenIds()])
      .then(([pool, solved]) => { if (live) setSet(pickSession(pool[Number(level)] ?? [], solved)); })
      .catch(() => live && setFailed(true));
    return () => { live = false; };
  }, [level, round]);

  if (failed) return <LoadFailed to="/learn" title={title} />;
  if (!set) return <Loading to="/learn" title={title} />;
  return <Session key={`${level}-${round}`} backTo="/learn" backLabel={t('puzzle.backLearn')} title={title} set={set} onMore={() => { setSet(null); setRound((r) => r + 1); }} />;
}
