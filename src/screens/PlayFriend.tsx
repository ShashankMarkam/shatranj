import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { TopBack } from '../ui/TopBack';
import { Segmented } from '../ui/Segmented';
import { TIME_CONTROLS } from '../live/game';
import { RequireAccount } from './RequireAccount';
import { RatedChoice, TimeGrid } from './TimeGrid';

type Side = 'w' | 'random' | 'b';

/** Challenge a friend: pick a time and a colour, get a link. The first person to open the link takes the other seat. */
export default function PlayFriend() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const to = useSearchParams()[0].get('to');
  const [tc, setTc] = useState(2);
  const [rated, setRated] = useState(false);
  const [side, setSide] = useState<Side>('random');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function create() {
    setBusy(true);
    setError('');
    try {
      const r = await fetch('/api/live/new', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...TIME_CONTROLS[tc], side, rated, ...(to && { to }) }) });
      if (r.status === 503) setError(t('live.off'));
      else if (r.status === 403) setError(t(((await r.json().catch(() => ({}))) as { error?: string }).error === 'ratedBan' ? 'live.errRatedBan' : 'live.errNotFriend'));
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
          <TimeGrid value={tc} onChange={setTc} daily />
          <RatedChoice rated={rated} onChange={setRated} />
          <div className="field">
            <span className="field-label">{t('live.side')}</span>
            <Segmented<Side> label={t('live.side')} value={side} onChange={setSide} options={(['w', 'random', 'b'] as const).map((v) => ({ value: v, label: t(`live.side.${v}`) }))} />
          </div>
          {error && <p role="alert" className="error">{error}</p>}
          <div className="lesson-foot">
            <button type="button" className="btn" disabled={busy} onClick={() => void create()}>{busy ? t('live.creating') : t('live.create')}</button>
          </div>
        </>
      </RequireAccount>
    </section>
  );
}
