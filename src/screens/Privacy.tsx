import { useTranslation } from 'react-i18next';
import { TopBack } from '../ui/TopBack';

const SECTIONS = ['stored', 'account', 'clubs', 'rating', 'notStored', 'counts', 'service', 'control'] as const;

export default function Privacy() {
  const { t } = useTranslation();
  return (
    <div className="stack doc">
      <TopBack to="/me/privacy" title={t('privacy.title')} />
      <p className="muted">{t('privacy.intro')}</p>
      {SECTIONS.map((k) => (
        <section key={k} className="card stack">
          <h2>{t(`privacy.${k}.h`)}</h2>
          <p>{t(`privacy.${k}.p`)}</p>
        </section>
      ))}
    </div>
  );
}
