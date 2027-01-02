import { Link, Navigate, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { finishStep } from '../coach/steps';
import { CoachNext } from '../coach/CoachNext';
import { PlayOut } from '../endgames/PlayOut';
import { DRILLS } from '../endgames/drills';
import { markDone } from '../endgames/done';
import { Ico } from '../ui/Ico';

/** One endgame drill, and the way to the next. */
export default function EndgameDrill() {
  const { t } = useTranslation();
  const { id } = useParams();
  const at = DRILLS.findIndex((d) => d.id === id);
  if (at < 0) return <Navigate to="/train/endgames" replace />;
  const drill = DRILLS[at];
  const next = DRILLS[at + 1];
  return (
    <PlayOut
      key={drill.id}
      task={{ ...drill, title: t(`endgame.${drill.id}.title`), idea: t(`endgame.${drill.id}.idea`) }}
      back={`/train/endgames?group=${drill.group}`}
      onWon={() => { markDone(drill.id); void finishStep('drill',drill.id); }}
      extra={<CoachNext />}
      next={next ? <Link className="btn btn-ico" to={`/train/endgames/${next.id}`}><Ico name="next" /><span>{t(`endgame.${next.id}.title`)}</span></Link>
        : <Link className="btn btn-ico" to="/train/endgames"><Ico name="list" /><span>{t('endgames.title')}</span></Link>}
    />
  );
}
