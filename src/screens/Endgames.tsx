import { Link, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { DRILLS, GROUPS, type Group } from '../endgames/drills';
import { doneDrills } from '../endgames/done';
import { MiniBoard } from '../openings/MiniBoard';
import { Ico } from '../ui/Ico';
import { Piece } from '../ui/Piece';
import { Stage } from '../ui/Stage';
import { TopBack } from '../ui/TopBack';

const ART: Record<Group, string> = { mates: 'wK', pawns: 'wP', rooks: 'wR', queens: 'wQ', minors: 'wB' };
const PAPER: Record<Group, string> = { mates: 'eco-A', pawns: 'eco-D', rooks: 'eco-C', queens: 'eco-B', minors: 'eco-E' };

/** Endgame practice: five kinds of ending, and the positions of one kind behind each. */
export default function Endgames() {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const done = doneDrills();
  const group = GROUPS.find((g) => g === params.get('group'));

  if (group) {
    return (
      <div className="pg">
        <TopBack to="/train/endgames" title={t(`endgames.group.${group}`)} />
        <ul className="op-grid">
          {DRILLS.filter((d) => d.group === group).map((d) => (
            <li key={d.id}>
              <Link className={`op-card ${PAPER[group]}`} to={`/train/endgames/${d.id}`}>
                <span className="op-thumb"><MiniBoard board={d.fen.split(' ')[0]} flip={d.you === 'b'} /></span>
                <strong className="op-name">{t(`endgame.${d.id}.title`)}</strong>
                <span className="op-meta">
                  <span className="muted small">{t(`eg.goal.${d.goal}`)}</span>
                  {done.has(d.id) && <span className="op-badge" role="img" aria-label={t('endgames.done')}>✓</span>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  const next = DRILLS.find((d) => !done.has(d.id)) ?? DRILLS[0];
  return (
    <Stage
      fen={next.fen} flip={next.you === 'b'} to={`/train/endgames/${next.id}`} label={t(`endgame.${next.id}.title`)}
      head={<TopBack to="/train" title={t('endgames.title')}><b className="num muted">{done.size}/{DRILLS.length}</b></TopBack>}
      foot={<Link className="btn btn-ico" to={`/train/endgames/${next.id}`}><Ico name="play" /><span>{t(`endgame.${next.id}.title`)}</span></Link>}
    >
      <div className="list-rows">
        {GROUPS.map((g) => {
          const all = DRILLS.filter((d) => d.group === g);
          return (
            <Link key={g} to={`/train/endgames?group=${g}`}>
              <Piece code={ART[g]} size={40} /><strong>{t(`endgames.group.${g}`)}</strong>
              <span className="muted small num">{all.filter((d) => done.has(d.id)).length}/{all.length}</span><Ico name="fwd" />
            </Link>
          );
        })}
      </div>
    </Stage>
  );
}
