import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { accountsEnabled, deleteCloudCopy, showSignIn, signOut, syncNow, useAccount } from '../sync/account';

/** Optional Google sign-in: progress follows you between devices. Hidden until a Google client id is configured. */
export function AccountPanel() {
  const { t } = useTranslation();
  const { signedIn, name, status } = useAccount();
  const btn = useRef<HTMLDivElement>(null);
  const [armed, setArmed] = useState(false);
  const [deleted, setDeleted] = useState(false);
  const showButton = !signedIn || status === 'expired';

  useEffect(() => {
    if (accountsEnabled && showButton && btn.current) void showSignIn(btn.current).catch(() => undefined);
  }, [showButton]);

  if (!accountsEnabled) return null;
  return (
    <div className="cell">
      <h2>{t('account.h')}</h2>
      <div className="panel">
        <div className="panel-row account-row">
          <span className="grow">
            {signedIn && <strong className="block">{name ? t('account.as', { name }) : t('account.signedIn')}</strong>}
            <span className="muted small block">{signedIn ? t(`account.status.${status}`) : t('account.intro')}</span>
            {deleted && <span className="muted small block">{t('account.deleted')}</span>}
            <Link className="small" to="/privacy">{t('account.privacy')}</Link>
          </span>
        </div>
        {showButton && <div className="panel-row"><div ref={btn} /></div>}
        {signedIn && (
          <div className="panel-row account-actions">
            <button type="button" className="btn secondary compact" onClick={() => void syncNow()} disabled={status === 'syncing'}>{t('account.syncNow')}</button>
            <button type="button" className="btn secondary compact" onClick={() => void signOut()}>{t('account.signOut')}</button>
            <button type="button" className={`btn secondary danger compact${armed ? " armed" : ""}`} onClick={() => { if (!armed) return setArmed(true); setArmed(false); void deleteCloudCopy().then((ok) => setDeleted(ok)); }}>
              {armed ? t('account.deleteConfirm') : t('account.deleteCloud')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
