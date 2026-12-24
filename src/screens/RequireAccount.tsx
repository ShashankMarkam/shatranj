import { useProfile } from '../profile/profile';
import { Waiting } from '../ui/Waiting';
import { useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Empty } from '../ui/Empty';
import { accountsEnabled, useAccount } from '../sync/account';
import { GoogleButton } from './GoogleButton';

let confirmed = false; // the server knows this account's username; forgotten on sign-out

/** Shows its children only to a signed-in player who has chosen a username; otherwise says what is missing and how to fix it. */
export function RequireAccount({ why, children }: { why: 'online' | 'friend' | 'friends' | 'clubs' | 'top' | 'games' | 'races'; children: ReactNode }) {
  const { t } = useTranslation();
  const { signedIn } = useAccount();
  const { pathname, search } = useLocation();
  const saved = useProfile().username !== '';
  const [checked, setChecked] = useState<boolean | null>(confirmed || null);
  const hasName = checked ?? (saved || null); // a name saved on this device is good enough to start with
  useEffect(() => {
    if (!signedIn) { confirmed = false; return; }
    let live = true;
    void fetch('/api/me').then((r) => (r.ok ? (r.json() as Promise<{ player?: unknown }>) : Promise.reject(new Error('failed')))).then((j) => { confirmed = Boolean(j.player); if (live) setChecked(confirmed); }).catch(() => live && setChecked(saved));
    return () => { live = false; };
  }, [signedIn, saved]);
  if (!accountsEnabled || !signedIn) {
    return (
      <Empty>
        <h2>{t(`need.${why}`)}</h2>
        {accountsEnabled && <GoogleButton />}
        <Link className="btn secondary" to="/play/game?bot=rohan">{t('need.bots')}</Link>
      </Empty>
    );
  }
  if (hasName === false) {
    return (
      <Empty pose="thoughtful">
        <p>{t('live.needUsername')}</p>
        <Link className="btn" to="/me/profile" state={{ back: pathname + search }}>{t('live.setUsername')}</Link>
      </Empty>
    );
  }
  return hasName ? <>{children}</> : <Waiting />;
}
