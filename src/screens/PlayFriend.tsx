import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Icon } from '../app/Icon';
import { TopBack } from '../ui/TopBack';
import { Segmented } from '../ui/Segmented';
import { TIME_CONTROLS, type TimeControl } from '../live/game';
import { accountsEnabled, useAccount } from '../sync/account';
import { GoogleButton } from './GoogleButton';

type Side = 'w' | 'random' | 'b';
const speedOf = (tc: TimeControl) => (tc.base < 180 ? 'bullet' : tc.base < 480 ? 'blitz' : tc.base < 1500 ? 'rapid' : 'classical');

/** Challenge a friend: pick a time and a colour, get a link. The first person to open the link takes the other seat. */
export default function PlayFriend() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { signedIn } = useAccount();
  const [hasName, setHasName] = useState<boolean | null>(null);
  const [tc, setTc] = useState(2);
  const [side, setSide] = useState<Side>('random');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!signedIn) return;
    let live = true;
    void fetch('/api/me').then((r) => r.json()).then((j: { player?: unknown }) => live && setHasName(Boolean(j.player))).catch(() => live && setHasName(false));
    return () => { live = false; };
  }, [signedIn]);

  async function create() {
    setBusy(true);
    setError('');
    try {
      const r = await fetch('/api/live/new', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...TIME_CONTROLS[tc], side }) });
      if (r.status === 503) setError(t('live.off'));
      else if (!r.ok) setError(t('live.errCreate'));
      else navigate(`/g/${((await r.json()) as { id: string }).id}`);
    } catch {
      setError(t('live.errCreate'));
    }
    setBusy(false);
  }

  return (
    <section className="stack">
      <TopBack to="/play" title={t('live.title')} preview={false} />
      {!accountsEnabled || !signedIn ? (
        <div className="panel-card">
          <Icon name="chai" size={44} />
          <p>{t('live.needAccount')}</p>
          {accountsEnabled && <GoogleButton />}
        </div>
      ) : hasName === false ? (
        <div className="panel-card">
          <Icon name="kamal" size={44} />
          <p>{t('live.needUsername')}</p>
          <Link className="btn" to="/me/profile">{t('live.setUsername')}</Link>
        </div>
      ) : (
        <>
          <div className="field">
            <span className="field-label">{t('live.time')}</span>
            <div className="tc-grid">
              {TIME_CONTROLS.map((c, i) => (
                <button key={i} type="button" className="seg tc" aria-pressed={i === tc} onClick={() => setTc(i)}>
                  <strong>{c.base / 60}+{c.inc}</strong>
                  <span className="small">{t(`live.speed.${speedOf(c)}`)}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="field">
            <span className="field-label">{t('live.side')}</span>
            <Segmented<Side> label={t('live.side')} value={side} onChange={setSide} options={(['w', 'random', 'b'] as const).map((v) => ({ value: v, label: t(`live.side.${v}`) }))} />
          </div>
          <p className="muted small">{t('live.friendly')}</p>
          {error && <p role="alert" className="error">{error}</p>}
          <div className="lesson-foot">
            <button type="button" className="btn" disabled={busy || hasName === null} onClick={() => void create()}>{busy ? t('live.creating') : t('live.create')}</button>
          </div>
        </>
      )}
    </section>
  );
}
