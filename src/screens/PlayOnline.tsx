import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { TopBack } from '../ui/TopBack';
import { TIME_CONTROLS } from '../live/game';
import { provisional } from '../live/glicko';
import { RequireAccount } from './RequireAccount';
import { RatedChoice, TimeGrid } from './TimeGrid';

interface Row { speed: string; rating: number; rd: number }
const post = (body: unknown) => fetch('/api/live/seek', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

/** Quick pairing: pick a clock, wait a few seconds, play someone close to your rating. */
function OnlineBody() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [tc, setTc] = useState(2);
  const [rated, setRated] = useState(true);
  const [ratings, setRatings] = useState<Row[]>([]);
  const [seeking, setSeeking] = useState(false);
  const [secs, setSecs] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    let live = true;
    void fetch('/api/me').then((r) => r.json()).then((j: { ratings?: Row[] }) => live && setRatings(j.ratings ?? [])).catch(() => undefined);
    return () => { live = false; };
  }, []);

  // while searching, ask the lobby every 3 seconds; leaving the screen or pressing Cancel leaves the queue
  useEffect(() => {
    if (!seeking) return;
    let stop = false;
    let timer: ReturnType<typeof setTimeout>;
    const started = Date.now();
    const poll = async () => {
      try {
        const r = await post({ ...TIME_CONTROLS[tc], rated });
        if (stop) return;
        if (r.status === 403) { setError(t(rated ? 'live.errRatedBan' : 'live.errCreate')); return setSeeking(false); }
        const j = (await r.json().catch(() => null)) as { status?: string; id?: string } | null;
        if (j?.status === 'matched' && j.id) return navigate(`/g/${j.id}`);
      } catch { /* a missed poll is fine: the next one is only 3 seconds away */ }
      if (!stop) timer = setTimeout(() => void poll(), 3000);
    };
    timer = setTimeout(() => void poll(), 0);
    const tick = setInterval(() => setSecs(Math.round((Date.now() - started) / 1000)), 1000);
    return () => { stop = true; clearTimeout(timer); clearInterval(tick); void post({ cancel: true }).catch(() => undefined); };
  }, [seeking, tc, rated, navigate, t]);

  if (seeking) {
    return (
      <div className="panel-card" role="status">
        <h2 className="side-h">{t('online.looking')}</h2>
        <p className="muted">{t('online.waited', { count: secs })}</p>
        <p className="muted small">{t('online.widening')}</p>
        <button type="button" className="btn secondary danger" onClick={() => { setSeeking(false); setSecs(0); }}>{t('live.cancel')}</button>
      </div>
    );
  }
  return (
    <>
      <p className="muted small">
        {ratings.length === 0 ? t('online.unrated') : ratings.map((r) => `${t(`live.speed.${r.speed}`)} ${r.rating}${provisional(r.rd) ? '?' : ''}`).join('  ')}
      </p>
      <TimeGrid value={tc} onChange={setTc} />
      <RatedChoice rated={rated} onChange={setRated} />
      {error && <p role="alert" className="error">{error}</p>}
      <div className="lesson-foot">
        <button type="button" className="btn" onClick={() => { setError(''); setSeeking(true); }}>{t('online.find')}</button>
      </div>
    </>
  );
}

export default function PlayOnline() {
  const { t } = useTranslation();
  return (
    <section className="stack">
      <TopBack to="/play" title={t('online.title')} preview={false} />
      <RequireAccount><OnlineBody /></RequireAccount>
    </section>
  );
}
