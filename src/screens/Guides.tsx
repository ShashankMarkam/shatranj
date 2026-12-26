import { Ico } from '../ui/Ico';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { TopBack } from '../ui/TopBack';
import { SheruSays } from '../ui/bits';
import { ALL_UNITS } from '../content/levels';
import { IMBALANCES } from '../content/guides';

/** Every idea we teach, A to Z, each opening its first lesson. */
export function ConceptIndex() {
  const { t, i18n } = useTranslation();
  const units = ALL_UNITS.filter((u) => u.lessonIds.length > 0)
    .map((u) => ({ u, title: t(u.titleKey) }))
    .sort((a, b) => a.title.localeCompare(b.title, i18n.language));
  return (
    <div className="stack doc">
      <TopBack to="/learn" title={t('concepts.title')} />
      <div className="panel p2">
        {units.map(({ u, title }) => (
          <Link key={u.id} className="panel-row" to={`/lesson/${u.lessonIds[0]}`}>
            <span className="grow"><strong>{title}</strong><span className="muted small block">{t(`recap.${u.id}`)}</span></span>
            <span className="chev"><Ico name="fwd" size={18} /></span>
          </Link>
        ))}
      </div>
    </div>
  );
}

/** The nine things to name in any position, before choosing a move. */
export function Imbalances() {
  const { t } = useTranslation();
  return (
    <div className="stack doc">
      <TopBack to="/learn" title={t('imb.title')} />
      <SheruSays><p>{t('imb.intro')}</p></SheruSays>
      <div className="grid-wide">
        {IMBALANCES.map((k, i) => (
          <section key={k} className="card imb">
            <span className="plan-no now" aria-hidden="true">{i + 1}</span>
            <h2>{t(`imb.${k}.name`)}</h2>
            <p>{t(`imb.${k}.text`)}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
