import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';

/** Any address that matches no screen: an old link or a typo. Shown inside the app shell. */
export function NotFound() {
  const { t } = useTranslation();
  return (
    <div className="card stack center">
      <h1>{t('notfound.title')}</h1>
      <p className="muted">{t('notfound.text')}</p>
      <Link className="btn" to="/">{t('notfound.home')}</Link>
    </div>
  );
}

/** A screen crashed. Shown on its own, since the shell may be what broke. */
export function Crash() {
  const { t } = useTranslation();
  return (
    <main className="column narrow">
      <div className="card stack center">
        <h1>{t('crash.title')}</h1>
        <p className="muted">{t('crash.text')}</p>
        <button type="button" className="btn" onClick={() => window.location.assign('/')}>{t('notfound.home')}</button>
      </div>
    </main>
  );
}
