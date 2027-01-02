import { useEffect, useState, useRef } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { TopBack } from '../ui/TopBack';
import { TIME_CONTROLS, isDaily, speedOf } from '../live/game';
import { provisional } from '../live/glicko';
import { RequireAccount } from './RequireAccount';
import { Ico } from '../ui/Ico';
import { Toggle } from '../ui/Toggle';
import { SheruSays } from '../ui/bits';
import { TimeGrid } from './TimeGrid';

interface Row { speed: string; rating: number; rd: number }
const post = (body: unknown) => fetch('/api/live/seek', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

/** Quick pairing: pick a clock, wait a few seconds, play someone close to your rating. */
function OnlineBody() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const wanted = Number(params.get('tc') ?? 3);
  const [tc, setTc] = useState(TIME_CONTROLS[wanted] && !isDaily(TIME_CONTROLS[wanted]) ? wanted : 3);

  const [rated, setRated] = useState(true);
  const [ratings, setRatings] = useState<Row[]>([]);
  const [seeking, setSeeking] = useState(params.get('go') === '1');
  const searchId = useRef(crypto.randomUUID());
  const onScreen = useRef(true);
  useEffect(() => { onScreen.current = true; return () => { onScreen.current = false; }; }, []);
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
    let matched = false;
    let request: Promise<Response> | null = null;
    const id = searchId.current;
    let timer: ReturnType<typeof setTimeout>;
    const started = Date.now();
    const poll = async () => {
      try {
        const r = await (request = post({ ...TIME_CONTROLS[tc], rated, searchId:id }));
        if (stop) return;
        if (r.status === 403) { setError(t(rated ? 'live.errRatedBan' : 'live.errCreate')); return setSeeking(false); }
        const j = (await r.json().catch(() => null)) as { status?: string; id?: string } | null;
        if (j?.status === 'matched' && j.id) { matched = true; return navigate(`/g/${j.id}`, { replace: true }); } // Back must not start a new search
      } catch { /* a missed poll is fine: the next one is only 3 seconds away */ }
      if (!stop) timer = setTimeout(() => void poll(), 3000);
    };
    timer = setTimeout(() => void poll(), 0);
    const tick = setInterval(() => setSecs(Math.round((Date.now() - started) / 1000)), 1000);
    return () => { stop = true; clearTimeout(timer); clearInterval(tick); if (!matched) void Promise.resolve(request).catch(()=>undefined).then(()=>post({ cancel: true, searchId:id }))
      // an opponent was found just as you cancelled: they are waiting, so go to the game (you can still abort it there)
      .then(async (r) => { const j = (await r.json().catch(() => null)) as { status?: string; id?: string } | null; if (j?.status === 'matched' && j.id && onScreen.current) navigate(`/g/${j.id}`, { replace: true }); })
      .catch(()=>undefined); };
  }, [seeking, tc, rated, navigate, t]);

  const row = ratings.find((r) => r.speed === speedOf(TIME_CONTROLS[tc]));
  const near = row ? `${row.rating}${provisional(row.rd) ? '?' : ''}` : '1500?';
  if (seeking) {
    return (
      <>
        <div className="card seek" role="status">
          <span className="spinner" aria-hidden="true" />
          <strong className="h3">{t('qm.near', { n: near })}</strong>
          <span className="muted small num">{TIME_CONTROLS[tc].base / 60}+{TIME_CONTROLS[tc].inc} · {t(rated ? 'live.rated' : 'live.casual')} · {t('online.waited', { count: secs })}</span>
          <span className="muted tiny">{t('online.widening')}</span>
        </div>
        {secs >= 45 && <SheruSays><p>{t('qm.long')}</p><Link className="small" to="/play/game">{t('pl.sheru')} ›</Link></SheruSays>}
        <div className="pg-foot"><button type="button" className="btn secondary btn-ico" onClick={() => { setSeeking(false); setSecs(0); }}><Ico name="x" /><span>{t('common.cancel')}</span></button></div>
      </>
    );
  }
  return (
    <>
      <TimeGrid value={tc} onChange={setTc} />
      <div className="card row-between"><span className="muted small">{t('qm.rating', { speed: t(`live.speed.${speedOf(TIME_CONTROLS[tc])}`) })}</span><b className="num">{near}</b></div>
      <div className="panel"><Toggle label={t('live.rated')} sub={t(rated ? 'live.ratedNote' : 'live.friendly')} on={rated} onChange={setRated} /></div>
      {!row && <p className="muted tiny">{t('online.unrated')}</p>}
      {error && <p role="alert" className="error">{error}</p>}
      <div className="pg-foot"><button type="button" className="btn btn-ico" onClick={() => { setError(''); searchId.current = crypto.randomUUID(); setSeeking(true); }}><Ico name="search" /><span>{t('online.find')}</span></button></div>
    </>
  );
}

export default function PlayOnline() {
  const { t } = useTranslation();
  return (
    <section className="pg">
      <TopBack to="/play" title={t('pl.quick')} />
      <RequireAccount why="online"><OnlineBody /></RequireAccount>
    </section>
  );
}
