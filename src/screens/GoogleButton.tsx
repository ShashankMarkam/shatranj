import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { accountsEnabled, showSignIn, useAccount } from '../sync/account';

/** Browsers built into other apps (X, Instagram, Facebook...), where Google refuses to sign anyone in. */
const IN_APP = /FBAN|FBAV|Instagram|Twitter|Line\/|Snapchat|LinkedInApp|MicroMessenger|; wv\)/i;

/** Google's own sign-in button, drawn into this spot, with a plain word about anything that stops it working. */
export function GoogleButton() {
  const { t } = useTranslation();
  const { signedIn, status } = useAccount();
  const ref = useRef<HTMLDivElement>(null);
  const [blocked, setBlocked] = useState(false); // Google's script did not arrive
  const [turn, setTurn] = useState(0);
  const [copied, setCopied] = useState(false);
  const inApp = IN_APP.test(navigator.userAgent);
  useEffect(() => {
    if (accountsEnabled && ref.current) void showSignIn(ref.current).catch(() => setBlocked(true));
  }, [turn]);
  const copy = () => void navigator.clipboard?.writeText(window.location.origin).then(() => setCopied(true), () => undefined);
  return (
    <div className="gis">
      <div ref={ref} />
      {inApp && !signedIn && (
        <div className="gis-note">
          <p>{t('signin.inApp')} <strong>{window.location.host}</strong></p>
          <button type="button" className="btn secondary compact" onClick={copy}>{t(copied ? 'signin.copied' : 'signin.copy')}</button>
        </div>
      )}
      {blocked && (
        <div className="gis-note" role="alert">
          <p>{t('signin.blocked')}</p>
          <button type="button" className="btn secondary compact" onClick={() => { setBlocked(false); setTurn(turn + 1); }}>{t('signin.again')}</button>
        </div>
      )}
      {!signedIn && status === 'error' && <p className="gis-note" role="alert">{t('signin.failed')}</p>}
    </div>
  );
}
