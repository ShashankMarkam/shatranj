import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Empty } from '../ui/Empty';
import { shouldReload } from '../app/update';

/** Any address that matches no screen: an old link or a typo. Shown inside the app shell. */
export function NotFound() {
  const { t } = useTranslation();
  return (
    <Empty pose="oops">
      <h1>{t('notfound.title')}</h1>
      <p className="muted">{t('notfound.text')}</p>
      <Link className="btn" to="/">{t('notfound.home')}</Link>
    </Empty>
  );
}

/** A screen crashed. Shown on its own, since the shell may be what broke. If only an update got in the way, the page loads again by itself. */
export function Crash() {
  const { t } = useTranslation();
  const [reload] = useState(shouldReload);
  useEffect(() => { if (reload) window.location.reload(); }, [reload]);
  if (reload) return null;
  return (
    <main className="column narrow">
      <Empty pose="worried">
        <h1>{t('crash.title')}</h1>
        <p className="muted">{t('crash.text')}</p>
        <button type="button" className="btn" onClick={() => window.location.assign('/')}>{t('notfound.home')}</button>
      </Empty>
    </main>
  );
}
