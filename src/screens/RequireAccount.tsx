import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Icon } from '../app/Icon';
import { accountsEnabled, useAccount } from '../sync/account';
import { GoogleButton } from './GoogleButton';

/** Shows its children only to a signed-in player who has chosen a username; otherwise says what is missing and how to fix it. */
export function RequireAccount({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const { signedIn } = useAccount();
  const [hasName, setHasName] = useState<boolean | null>(null);
  useEffect(() => {
    if (!signedIn) return;
    let live = true;
    void fetch('/api/me').then((r) => r.json()).then((j: { player?: unknown }) => live && setHasName(Boolean(j.player))).catch(() => live && setHasName(false));
    return () => { live = false; };
  }, [signedIn]);
  if (!accountsEnabled || !signedIn) {
    return (
      <div className="panel-card">
        <Icon name="chai" size={44} />
        <p>{t('live.needAccount')}</p>
        {accountsEnabled && <GoogleButton />}
      </div>
    );
  }
  if (hasName === false) {
    return (
      <div className="panel-card">
        <Icon name="kamal" size={44} />
        <p>{t('live.needUsername')}</p>
        <Link className="btn" to="/me/profile">{t('live.setUsername')}</Link>
      </div>
    );
  }
  return hasName ? <>{children}</> : null;
}
