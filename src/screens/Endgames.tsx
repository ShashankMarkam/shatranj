import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { TopBack } from '../ui/TopBack';
import { Icon, type IconName } from '../app/Icon';
import { DRILLS, GROUPS } from '../endgames/drills';
import { doneDrills } from '../endgames/done';

const GROUP_ICON: Record<string, IconName> = { mates: 'crown', pawns: 'pawn', rooks: 'rook' };

/** Endgame practice: drills against Stockfish, grouped by kind. */
export default function Endgames() {
  const { t } = useTranslation();
  const done = doneDrills();
  return (
    <div className="stack">
      <TopBack to="/train" title={t('endgames.title')} preview={false} />
      <p className="muted">{t('endgames.intro')}</p>
      <div className="rows">
        {GROUPS.map((g) => (
          <div key={g} className="cell">
            <h2>{t(`endgames.group.${g}`)}</h2>
            <div className="panel">
              {DRILLS.filter((d) => d.group === g).map((d) => (
                <Link key={d.id} className="panel-row" to={`/train/endgames/${d.id}`}>
                  <Icon name={GROUP_ICON[g]} size={36} />
                  <span className="grow">
                    <strong>{t(`endgame.${d.id}.title`)}</strong>
                    <span className="muted small block">{t(`endgames.goal.${d.goal}`, { n: 25 })}</span>
                  </span>
                  {done.has(d.id) && <span className="count-chip" aria-label={t('endgames.done')}>✓</span>}
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
