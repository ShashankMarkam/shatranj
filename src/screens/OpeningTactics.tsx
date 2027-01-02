import { useEffect, useState } from 'react';
import { Navigate, useParams } from 'react-router';
import { useOpenings } from '../openings/useOpenings';
import tactics from '../openings/tactics.json';
import { usePuzzleStats } from '../puzzles/rating';
import { loadTheme, nearest, seenIds, type PuzzleItem } from '../puzzles/store';
import { LoadFailed, Loading } from '../ui/Loading';
import { Session } from './PuzzlePlay';

/** Ten puzzles from real games of one opening, near the player's own puzzle rating. */
export default function OpeningTactics() {
  const { famId = '' } = useParams();
  return <FamRun key={famId} famId={famId} />;
}

function FamRun({ famId }: { famId: string }) {
  const { data } = useOpenings();
  const stats = usePuzzleStats();
  const [set, setSet] = useState<PuzzleItem[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [round, setRound] = useState(0);
  const back = `/train/openings/${famId}`, title = data?.famById.get(famId)?.name ?? '';
  const rating = stats?.rating, known = Object.hasOwn(tactics, famId);

  useEffect(() => {
    if (rating === undefined || !known || set || failed) return; // the set stays the same while the rating moves
    let live = true;
    Promise.all([loadTheme(`opening-${famId}`), seenIds()]).then(([items, solved]) => { if (live) setSet(nearest(items, solved, rating)); }, () => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [famId, known, rating, set, failed]);

  if (!known) return <Navigate to={back} replace />;
  if (failed) return <LoadFailed to={back} title={title} />;
  if (!set) return <Loading to={back} title={title} />;
  return <Session key={round} backTo={back} backLabel={title} title={title} set={set} onMore={() => { setSet(null); setRound(round + 1); }} />;
}
