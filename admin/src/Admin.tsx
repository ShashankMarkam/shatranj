import { lazy, Suspense, useState } from 'react';
import { useSearchParams } from 'react-router';
import logo from '../../public/icons/logo.svg';
import { useTranslation } from 'react-i18next';
import { Ico, type IcoName } from '../../src/ui/Ico';
import { Segmented } from '../../src/ui/Segmented';
import { Avatar } from '../../src/profile/profile';
import { CommunityPage, GamesPage, LearningPage, OverviewPage, PlayersPage, type Tab } from './Pages';
import { PlayerSheet } from './PlayerSheet';
import { SignIn } from './SignIn';
import { useAdmin, useTx, type Overview } from './data';

// loaded on its own, so the sign-in page and first paint do not carry it
const AskPanel = lazy(() => import('./ask/AskPanel'));

const APP = 'https://shatranj-app.pages.dev';

const TABS: Record<Tab, { icon: IcoName; page: typeof OverviewPage }> = {
  overview: { icon: 'home', page: OverviewPage },
  players: { icon: 'users', page: PlayersPage },
  games: { icon: 'swords', page: GamesPage },
  learning: { icon: 'book', page: LearningPage },
  community: { icon: 'chat', page: CommunityPage },
};

/** The owner's dashboard. The server decides who may see it. */
export default function Admin() {
  const { t } = useTranslation();
  const tx = useTx();
  const [q, setQ] = useSearchParams();
  const [days, setDays] = useState(30);
  const [who, setWho] = useState<string | null>(null);
  const [dark, setDark] = useState(document.documentElement.dataset.theme === 'dark');
  const { data: d, fail, busy, again } = useAdmin<Overview>(`days=${days}&tz=${-new Date().getTimezoneOffset()}`);
  const asked = q.get('tab') ?? '';
  const tab: Tab = asked in TABS ? (asked as Tab) : 'overview';
  const go = (x: Tab) => { setQ(x === 'overview' ? {} : { tab: x }); window.scrollTo(0, 0); };
  const Page = TABS[tab].page;

  const flip = () => {
    const theme = dark ? 'light' : 'dark';
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('theme', theme); } catch { /* storage blocked: it lasts until reload */ }
    setDark(!dark);
  };
  const signOut = () => void fetch('/api/session', { method: 'DELETE' }).catch(() => undefined).then(again);

  if (fail === 'signin' || fail === 'forbidden') return (
    <main className="dash dash-gate">
      <section className="dash-card">
        <img src={logo} alt="" width="56" height="56" />
        <h1>{tx(fail === 'signin' ? 'signin' : 'notYours')}</h1>
        {fail === 'signin' ? <SignIn onDone={again} /> : <button type="button" className="dash-more" onClick={signOut}>{tx('signout')}</button>}
      </section>
    </main>
  );

  const tools = (
    <>
      <button type="button" className={`dash-round${busy ? ' busy' : ''}`} aria-label={tx('refresh')} title={tx('refresh')} onClick={again}><Ico name="refresh" /></button>
      <button type="button" className="dash-round" aria-label={tx(dark ? 'light' : 'night')} title={tx(dark ? 'light' : 'night')} onClick={flip}><Ico name={dark ? 'sun' : 'moon'} /></button>
    </>
  );
  const leave = <button type="button" className="dash-round" aria-label={tx('signout')} title={tx('signout')} onClick={signOut}><Ico name="door" /></button>;
  return (
    <div className="dash">
      <header className="dash-top">
        <span className="dash-brand"><img src={logo} alt="" width="32" height="32" /><span>{t('app.name')}</span></span>
        <nav aria-label={tx('sections')}>
          {(Object.keys(TABS) as Tab[]).map((k) => <button key={k} type="button" aria-current={k === tab ? 'page' : undefined} aria-label={tx(`tab.${k}`)} onClick={() => go(k)}><Ico name={TABS[k].icon} size={22} /><span>{tx(`tab.${k}`)}</span></button>)}
        </nav>
        <div className="dash-right">
          <span className="dash-small">{tools}{leave}</span>
          <button type="button" className="dash-round dash-seek" aria-label={tx('search')} title={tx('search')} onClick={() => { go('players'); setTimeout(() => document.getElementById('dash-search')?.focus(), 50); }}><Ico name="search" /></button>
          <button type="button" className="dash-round" aria-label={tx('reportsN', { n: d?.totals.reports ?? 0 })} title={tx('reportsN', { n: d?.totals.reports ?? 0 })} onClick={() => go('community')}><Ico name="bell" />{(d?.totals.reports ?? 0) > 0 && <i>{d!.totals.reports}</i>}</button>
          <a href={APP} target="_blank" rel="noreferrer" aria-label={tx('back')} title={tx('back')}><Avatar avatar={d?.owner.avatar ?? ''} size={40} /></a>
        </div>
      </header>
      <aside className="dash-rail" aria-label={tx('tools')}><div>{tools}</div><div>{leave}</div></aside>
      <main>
        <div className="dash-title">
          <h1>{tab === 'overview' ? <>{tx('welcome')} <span>{d?.owner.name}</span></> : tx(`tab.${tab}`)}</h1>
          <Segmented label={tx('range')} value={days} options={[1, 7, 30, 90, 365].map((n) => ({ value: n, label: tx(`range.${n}`), name: tx(`range.${n}.long`) }))} onChange={setDays} />
        </div>
        {fail === 'error' && <p className="dash-fail" role="alert">{tx('failed')} <button type="button" onClick={again}>{tx('retry')}</button></p>}
        {d && tab === 'overview' && <Suspense><AskPanel days={days} /></Suspense>}
        {d ? <Page d={d} open={setWho} go={go} /> : !fail && <p className="dash-none flat" role="status">{tx('loading')}</p>}
      </main>
      {who && <PlayerSheet id={who} onClose={() => setWho(null)} />}
    </div>
  );
}
