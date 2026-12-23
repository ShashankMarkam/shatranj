import { useTranslation } from 'react-i18next';
import { TopBack } from '../ui/TopBack';

/** What the server really does to keep online games fair, and what it cannot do. */
export default function FairPlay() {
  const { t } = useTranslation();
  return (
    <section className="stack">
      <TopBack to="/me/privacy" title={t('fp.title')} />
      <h2 className="display" style={{ fontSize: 26 }}>{t('fp.h')}</h2>
      <div className="panel">
        {[1, 2, 3, 4].map((i) => <div key={i} className="panel-row"><span className="plan-no now">{i}</span><span className="grow small">{t(`fp.${i}`)}</span></div>)}
      </div>
      <p className="muted small">{t('fp.limits')}</p>
    </section>
  );
}
