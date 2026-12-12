import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { TopBack } from '../ui/TopBack';
import { Segmented } from '../ui/Segmented';
import { TIME_CONTROLS, type TimeControl } from '../live/game';
import { RequireAccount } from './RequireAccount';

type Side = 'w' | 'random' | 'b';
const speedOf = (tc: TimeControl) => (tc.base < 180 ? 'bullet' : tc.base < 480 ? 'blitz' : tc.base < 1500 ? 'rapid' : 'classical');

/** Challenge a friend: pick a time and a colour, get a link. The first person to open the link takes the other seat. */
export default function PlayFriend() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const to = useSearchParams()[0].get('to');
  const [tc, setTc] = useState(2);
  const [side, setSide] = useState<Side>('random');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function create() {
    setBusy(true);
    setError('');
    try {
      const r = await fetch('/api/live/new', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...TIME_CONTROLS[tc], side, ...(to && { to }) }) });
      if (r.status === 503) setError(t('live.off'));
      else if (r.status === 403) setError(t('live.errNotFriend'));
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
      <RequireAccount>
        <>
          {to && <p><strong>{t('live.challenging', { name: `@${to}` })}</strong></p>}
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
            <button type="button" className="btn" disabled={busy} onClick={() => void create()}>{busy ? t('live.creating') : t('live.create')}</button>
          </div>
        </>
      </RequireAccount>
    </section>
  );
}
