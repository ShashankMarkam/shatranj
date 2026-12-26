import { Flair } from '../profile/Flair';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Ico } from '../ui/Ico';
import { useTranslation } from 'react-i18next';
import { Avatar, useProfile } from '../profile/profile';
import { TopBack } from '../ui/TopBack';
import { Toggle } from '../ui/Toggle';
import { usePrefs } from '../prefs/prefs';
import { updateSettings, useSettings } from '../progress/settings';
import { useAccount } from '../sync/account';

interface Mine { blocked: { username: string; displayName: string; avatar: string }[]; acceptRequests: boolean; acceptChallenges: boolean }

/** Who can reach you and what they see. The choices about other players live on the server, so they need an account. */
export default function PrivacySettings() {
  const { t } = useTranslation();
  const { signedIn } = useAccount();
  const profile = useProfile();
  const prefs = usePrefs();
  const counts = useSettings()?.analyticsOptIn ?? false;
  const [mine, setMine] = useState<Mine | null>(null);
  const [error, setError] = useState(false);
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!signedIn) return;
    let live = true;
    void fetch('/api/friends').then((r) => (r.ok ? r.json() : null)).then((d) => { if (live && d) setMine(d as Mine); }).catch(() => live && setError(true));
    return () => { live = false; };
  }, [signedIn, n]);
  const act = (body: unknown) => {
    setError(false);
    void fetch('/api/friends', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then((r) => { if (!r.ok) setError(true); setN((x) => x + 1); }).catch(() => setError(true));
  };
  const who = (k: string) => <div key={k} className="panel-row slim"><span className="grow"><strong>{t(`pv.${k}`)}</strong></span><span className="badge">{t(`pv.${k}.who`)}</span></div>;
  return (
    <section className="stack">
      <TopBack to="/me?tab=settings" title={t('me.privacy')} />
      <h2>{t('pv.who')}</h2>
      <div className="panel">
        {mine ? <Toggle label={t('friends.acceptGames')} on={mine.acceptChallenges} onChange={(value) => { setMine({ ...mine, acceptChallenges: value }); act({ action: 'setChallenges', value }); }} /> : who('challenge')}
        {who('message')}
        {mine && <Toggle label={t('friends.acceptReq')} sub={t('friends.acceptHint')} on={mine.acceptRequests} onChange={(value) => { setMine({ ...mine, acceptRequests: value }); act({ action: 'setAccept', value }); }} />}
      </div>
      {error && <p className="error" role="alert">{t('friends.errGeneric')}</p>}
      <Link className="card" to="/me/profile" style={{ display: 'flex', gap: 12, alignItems: 'center', textDecoration: 'none', color: 'inherit' }}>
        <Avatar avatar={profile.avatar} size={40} />
        <span className="small"><strong>{profile.username ? `@${profile.username}` : t('me.guest')} <Flair id={profile.flair} /></strong><br /><span className="muted">{t('profile.publicNote')}</span></span>
      </Link>
      <div className="panel">
        <Toggle label={t('acc.counts')} sub={t('acc.counts.sub')} on={counts} onChange={(v) => void updateSettings({ analyticsOptIn: v })} />
        <Link className="panel-row slim" to="/me/chat"><span className="grow"><strong>{t('cs.title')}</strong></span><span className="muted small">{t(prefs.chat ? 'cs.quick' : 'cs.off')}</span><span className="chev"><Ico name="fwd" size={18} /></span></Link>
        <Link className="panel-row slim" to="/fair-play"><span className="grow"><strong>{t('fp.title')}</strong></span><span className="chev"><Ico name="fwd" size={18} /></span></Link>
        <Link className="panel-row slim" to="/privacy"><span className="grow"><strong>{t('pv.policy')}</strong></span><span className="chev"><Ico name="fwd" size={18} /></span></Link>
      </div>
      {mine && mine.blocked.length > 0 && (
        <>
          <h2>{t('friends.blocked')}</h2>
          <div className="panel">
            {mine.blocked.map((p) => (
              <div key={p.username} className="panel-row"><Avatar avatar={p.avatar} size={36} /><span className="grow"><strong>{p.displayName || p.username}</strong><span className="muted small">@{p.username}</span></span>
                <button type="button" className="btn secondary compact" style={{ width: 'auto' }} onClick={() => act({ action: 'unblock', username: p.username })}>{t('friends.unblock')}</button></div>
            ))}
          </div>
        </>
      )}
      {!signedIn && <p className="muted small">{t('pv.signin')}</p>}
    </section>
  );
}
