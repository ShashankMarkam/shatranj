import { useTranslation } from 'react-i18next';
import { TopBack } from '../ui/TopBack';
import { CURRENT_VERSION, UPDATES, updateKey } from '../content/updates';

export default function Updates() {
  const { t, i18n } = useTranslation();
  const day = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString(i18n.language, { day: 'numeric', month: 'long', year: 'numeric' });
  return (
    <div className="stack doc">
      <TopBack to="/me?tab=settings" title={t('updates.title')} />
      <p className="muted">{t('updates.intro', { version: CURRENT_VERSION })}</p>
      {UPDATES.map((u) => (
        <section key={u.version} className="card stack">
          <p className="eyebrow">{t('updates.version', { version: u.version })} · {day(u.date)}</p>
          <h2>{t(`${updateKey(u.version)}.title`)}</h2>
          <ul>
            {Array.from({ length: u.items }, (_, i) => <li key={i}>{t(`${updateKey(u.version)}.${i + 1}`)}</li>)}
          </ul>
        </section>
      ))}
    </div>
  );
}
