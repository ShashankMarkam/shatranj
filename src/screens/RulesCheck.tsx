import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { TopBack } from '../ui/TopBack';
import { Ico } from '../ui/Ico';

const RULES = [
  { id: 'castling', img: '/art/rule-castling.webp' },
  { id: 'enpassant', img: '/art/rule-enpassant.webp' },
  { id: 'promotion', img: '/art/rule-promotion.webp' },
  { id: 'draws', img: '/art/rule-draws.webp' },
  { id: 'touchmove', img: '/art/rule-touchmove.webp' },
] as const;

/** Rules refresher (canvas W03): the five rules people forget, then on to finding your level. */
export default function RulesCheck() {
  const { t } = useTranslation();
  return (
    <div className="pg">
      <TopBack to="/start" title={t('rules.title')} />
      <ul className="rule-rows">
        {RULES.map((r) => (
          <li key={r.id} className="card"><img src={r.img} alt="" width="44" height="44" /><span><strong>{t(`rules.${r.id}`)}</strong><span className="muted">{t(`rules.${r.id}.sub`)}</span></span></li>
        ))}
      </ul>
      <div className="pg-foot"><Link className="btn btn-ico" to="/start/check"><Ico name="target" /><span>{t('rules.find')}</span></Link></div>
    </div>
  );
}
