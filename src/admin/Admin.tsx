import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Ico, type IcoName } from '../ui/Ico';
import { Segmented } from '../ui/Segmented';
import { Avatar } from '../profile/profile';
import { isDarkNow, setThemeChoice, useThemeChoice } from '../app/theme';
import { useAccount } from '../sync/account';
import { NotFound } from '../screens/ErrorPages';
import { GoogleButton } from '../screens/GoogleButton';
import { CommunityPage, GamesPage, LearningPage, OverviewPage, PlayersPage, type Tab } from './Pages';
import { PlayerSheet } from './PlayerSheet';
import { useAdmin, useTx, type Overview } from './data';
import './admin.css';

const TABS: Record<Tab, { icon: IcoName; page: typeof OverviewPage }> = {
  overview: { icon: 'home', page: OverviewPage },
  players: { icon: 'users', page: PlayersPage },
  games: { icon: 'swords', page: GamesPage },
  learning: { icon: 'book', page: LearningPage },
  community: { icon: 'chat', page: CommunityPage },
};

/** The owner's dashboard. The server decides who may see it; everyone else gets the page for an address that does not exist. */
export default function Admin() {
  const { signedIn, status } = useAccount();
  // a fresh sign-in asks the server again, also after an old one ran out
  return <Dashboard key={String(signedIn && status !== 'expired')} />;
}

function Dashboard() {
  const { t } = useTranslation();
  const tx = useTx();
  const [q, setQ] = useSearchParams();
  const [days, setDays] = useState(30);
  const [who, setWho] = useState<string | null>(null);
  const dark = isDarkNow(useThemeChoice());
  const { data: d, fail, busy, again } = useAdmin<Overview>(`days=${days}&tz=${-new Date().getTimezoneOffset()}`);
  const asked = q.get('tab') ?? '';
  const tab: Tab = asked in TABS ? (asked as Tab) : 'overview';
  const go = (x: Tab) => { setQ(x === 'overview' ? {} : { tab: x }); window.scrollTo(0, 0); };
  const Page = TABS[tab].page;

  if (fail === 'forbidden') return <main className="column narrow"><NotFound /></main>;
  if (fail === 'signin') return <main className="ad ad-gate"><section className="ad-card"><img src="/icons/logo.svg" alt="" width="56" height="56" /><h1>{tx('signin')}</h1><GoogleButton /></section></main>;

  const tools = (
    <>
      <button type="button" className={`ad-round${busy ? ' busy' : ''}`} aria-label={tx('refresh')} title={tx('refresh')} onClick={again}><Ico name="refresh" /></button>
      <button type="button" className="ad-round" aria-label={tx(dark ? 'light' : 'night')} title={tx(dark ? 'light' : 'night')} onClick={() => setThemeChoice(dark ? 'light' : 'dark')}><Ico name={dark ? 'sun' : 'moon'} /></button>
    </>
  );
  return (
    <div className="ad">
      <header className="ad-top">
        <Link className="ad-brand" to="/admin"><img src="/icons/logo.svg" alt="" width="32" height="32" /><span>{t('app.name')}</span></Link>
        <nav aria-label={tx('sections')}>
          {(Object.keys(TABS) as Tab[]).map((k) => <button key={k} type="button" aria-current={k === tab ? 'page' : undefined} aria-label={tx(`tab.${k}`)} onClick={() => go(k)}><Ico name={TABS[k].icon} size={22} /><span>{tx(`tab.${k}`)}</span></button>)}
        </nav>
        <div className="ad-right">
          <span className="ad-small">{tools}</span>
          <button type="button" className="ad-round" aria-label={tx('search')} title={tx('search')} onClick={() => { go('players'); setTimeout(() => document.getElementById('ad-search')?.focus(), 50); }}><Ico name="search" /></button>
          <button type="button" className="ad-round" aria-label={tx('reportsN', { n: d?.totals.reports ?? 0 })} title={tx('reportsN', { n: d?.totals.reports ?? 0 })} onClick={() => go('community')}><Ico name="bell" />{(d?.totals.reports ?? 0) > 0 && <i>{d!.totals.reports}</i>}</button>
          <Link to="/me" aria-label={tx('mine')} title={tx('mine')}><Avatar avatar={d?.owner.avatar ?? ''} size={40} /></Link>
        </div>
      </header>
      <aside className="ad-rail" aria-label={tx('tools')}><div>{tools}</div><div><Link className="ad-round" to="/" aria-label={tx('back')} title={tx('back')}><Ico name="door" /></Link></div></aside>
      <main>
        <div className="ad-title">
          <h1>{tab === 'overview' ? <>{tx('welcome')} <span>{d?.owner.name}</span></> : tx(`tab.${tab}`)}</h1>
          <Segmented label={tx('range')} value={days} options={[7, 30, 90, 365].map((n) => ({ value: n, label: tx(`range.${n}`), name: tx(`range.${n}.long`) }))} onChange={setDays} />
        </div>
        {fail === 'error' && <p className="ad-fail" role="alert">{tx('failed')} <button type="button" onClick={again}>{tx('retry')}</button></p>}
        {d ? <Page d={d} open={setWho} go={go} /> : !fail && <p className="ad-none flat" role="status">{tx('loading')}</p>}
      </main>
      {who && <PlayerSheet id={who} onClose={() => setWho(null)} />}
    </div>
  );
}
