import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { TopBack } from '../ui/TopBack';
import { Ico } from '../ui/Ico';
import { DRILLS, GROUPS } from '../endgames/drills';
import { doneDrills } from '../endgames/done';

/** Endgame practice: drills against Stockfish, grouped by kind. */
export default function Endgames() {
  const { t } = useTranslation();
  const done = doneDrills();
  const next = DRILLS.find((d) => !done.has(d.id));
  return (
    <div className="pg">
      <TopBack to="/train" title={t('train.endgames')} />
      <h2 className="display">{t('endgames.title')}</h2>
      <p className="muted small">{t('endgames.intro')}</p>
      <div className="two-up">
        {GROUPS.map((g) => (
          <div key={g} style={{ display: 'grid', gap: 8, alignContent: 'start' }}>
            <h3 className="eyebrow">{t(`endgames.group.${g}`)}</h3>
            <div className="panel">
              {DRILLS.filter((d) => d.group === g).map((d) => (
                <Link key={d.id} className="panel-row" to={`/train/endgames/${d.id}`}>
                  {done.has(d.id) ? <span className="plan-no done" aria-label={t('endgames.done')}>✓</span> : <span className="plan-no" aria-hidden="true" />}
                  <span className="grow"><strong>{t(`endgame.${d.id}.title`)}</strong><span className="muted small">{t(`endgames.goal.${d.goal}`, { n: 25 })}</span></span>
                  <span className="chev" aria-hidden="true">›</span>
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>
      {next && <div className="pg-foot"><Link className="btn btn-ico" to={`/train/endgames/${next.id}`}><Ico name="play" /><span>{t('eg.next', { name: t(`endgame.${next.id}.title`) })}</span></Link></div>}
    </div>
  );
}
