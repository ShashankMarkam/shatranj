import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { TopBack } from '../ui/TopBack';
import { Segmented } from '../ui/Segmented';
import { TIME_CONTROLS, isDaily } from '../live/game';
import { RequireAccount } from './RequireAccount';
import { Ico } from '../ui/Ico';
import { Toggle } from '../ui/Toggle';
import { SheruSays } from '../ui/bits';
import { TimeGrid } from './TimeGrid';

const DAILY = TIME_CONTROLS.findIndex(isDaily);
const MINUTES = [1, 2, 3, 5, 7, 10, 12, 15, 20, 25, 30, 45, 60, 90];
const INCREMENTS = [0, 1, 2, 3, 5, 10, 15, 30, 60];
const REFUSED: Record<string, string> = { ratedBan: 'live.errRatedBan', closed: 'live.errClosed' };
type Side = 'w' | 'random' | 'b';

/** Challenge a friend: pick a time and a colour, get a link. The first person to open the link takes the other seat. */
export default function PlayFriend() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const to = params.get('to');
  const [tc, setTc] = useState(params.get('daily') ? DAILY : 3);
  const [rated, setRated] = useState(false);
  const [own, setOwn] = useState<{ min: number; inc: number } | null>(null);
  const [side, setSide] = useState<Side>('random');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function create() {
    setBusy(true);
    setError('');
    try {
      const r = await fetch('/api/live/new', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...(own ? { base: own.min * 60, inc: own.inc } : TIME_CONTROLS[tc]), side, rated, ...(to && { to }) }) });
      if (r.status === 503) setError(t('live.off'));
      else if (r.status === 403) setError(t(REFUSED[((await r.json().catch(() => ({}))) as { error?: string }).error ?? ''] ?? 'live.errNotFriend'));
      else if (!r.ok) setError(t('live.errCreate'));
      else navigate(`/g/${((await r.json()) as { id: string }).id}`);
    } catch {
      setError(t('live.errCreate'));
    }
    setBusy(false);
  }

  return (
    <section className="pg">
      <TopBack to="/play" title={t('pl.invite')} />
      <RequireAccount why="friend">
        <>
          {to && <p><strong>{t('live.challenging', { name: `@${to}` })}</strong></p>}
          <TimeGrid value={own ? -1 : tc} onChange={(v) => { setOwn(null); setTc(v); }} daily />
          <div className="panel"><Toggle label={t('pf.custom')} on={!!own} onChange={(v) => setOwn(v ? { min: 5, inc: 0 } : null)} /></div>
          {own && (
            <div className="g-tools range">
              <label><span className="muted small">{t('pf.minutes')}</span><select className="input" value={own.min} onChange={(e) => setOwn({ ...own, min: Number(e.target.value) })}>{MINUTES.map((m) => <option key={m} value={m}>{m}</option>)}</select></label>
              <label><span className="muted small">{t('pf.increment')}</span><select className="input" value={own.inc} onChange={(e) => setOwn({ ...own, inc: Number(e.target.value) })}>{INCREMENTS.map((m) => <option key={m} value={m}>{m}</option>)}</select></label>
            </div>
          )}
          <div className="field">
            <span className="field-label">{t('live.side')}</span>
            <Segmented<Side> label={t('live.side')} value={side} onChange={setSide} options={(['w', 'random', 'b'] as const).map((v) => ({ value: v, label: t(`live.side.${v}`) }))} />
          </div>
          <div className="panel"><Toggle label={t('live.rated')} sub={t(rated ? 'live.ratedNote' : 'live.friendly')} on={rated} onChange={setRated} /></div>
          <SheruSays><p>{t('pf.how')}</p></SheruSays>
          {error && <p role="alert" className="error">{error}</p>}
          <div className="pg-foot">
            <button type="button" className="btn btn-ico" disabled={busy} onClick={() => void create()}><Ico name="invite" /><span>{busy ? t('live.creating') : t('live.create')}</span></button>
          </div>
        </>
      </RequireAccount>
    </section>
  );
}
