import { useEffect, useState } from 'react';
import { Link, Navigate, Outlet, useLocation, ScrollRestoration } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../progress/db';
import { CLOCK_EVENT, today } from '../progress/clock';
import { displayStreak } from '../progress/streak';
import { Icon, type IconName } from './Icon';
import { useAccount } from '../sync/account';
import { Avatar, useProfile } from '../profile/profile';
import { INTRO_KEY } from '../screens/Welcome';
import { useOnline } from './install';
import { noteTab } from './back';

function GoalRing({ done, goal }: { done: number; goal: number }) {
  const r = 9;
  const c = 2 * Math.PI * r;
  const frac = goal > 0 ? Math.min(done / goal, 1) : 0;
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
      <circle cx="11" cy="11" r={r} fill="none" stroke="var(--border)" strokeWidth="3" />
      <circle
        cx="11" cy="11" r={r} fill="none" stroke="var(--brand)" strokeWidth="3"
        strokeDasharray={c} strokeDashoffset={c * (1 - frac)}
        strokeLinecap="round" transform="rotate(-90 11 11)"
      />
    </svg>
  );
}

/** Streak, points, today's goal and the bell. In the top bar on phones, in the side menu on wide screens. */
function Stats() {
  const { t } = useTranslation();
  // The dev date panel moves "today"; re-read the numbers when it does.
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const on = () => setTick((n) => n + 1);
    window.addEventListener(CLOCK_EVENT, on);
    return () => window.removeEventListener(CLOCK_EVENT, on);
  }, []);
  const stats = useLiveQuery(async () => {
    const [streak, settings, daily] = await Promise.all([
      db.streak.get('main'),
      db.settings.get('main'),
      db.daily.toArray(),
    ]);
    const day = today();
    return {
      streak: displayStreak(streak, day),
      xp: daily.reduce((sum, d) => sum + d.xp, 0),
      done: (daily.find((d) => d.date === day)?.lessons ?? 0) + Math.floor((daily.find((d) => d.date === day)?.puzzles ?? 0) / 10),
      goal: settings?.dailyGoal ?? 1,
    };
  }, [tick]);
  const s = stats ?? { streak: 0, xp: 0, done: 0, goal: 1 };

  return (
    <div className="stats">
      <Link to="/me/streak" className={`stat streak${s.streak === 0 ? ' at-risk' : ''}`} aria-label={t('topbar.streak', { count: s.streak })} title={t('topbar.streak.tip')}>
        <Icon name="diya" size={22} width={4} /> {s.streak}
      </Link>
      <Link to="/me" className="stat xp" aria-label={t('topbar.xp', { count: s.xp })} title={t('topbar.xp.tip')}>
        <Icon name="goti" size={20} width={4} /> {s.xp}
      </Link>
      <Link to="/me?tab=settings" className="stat goal" aria-label={t('topbar.goal', { done: s.done, goal: s.goal })} title={t('topbar.goal.tip')}>
        <GoalRing done={s.done} goal={s.goal} /> {s.done}/{s.goal}
      </Link>
      <Bell />
    </div>
  );
}

function TopBar() {
  const { t } = useTranslation();
  return (
    <header className="topbar">
      <div className="column">
        <Link className="brand" to="/" title={t('topbar.brand')}><img src="/icons/logo.svg" alt="" width="28" height="28" />{t('app.name')}</Link>
        <Stats />
      </div>
    </header>
  );
}

/** Friend requests, challenges and daily games waiting for your move. Looks every minute while the app is open and signed in. */
function Bell() {
  const { t } = useTranslation();
  const { signedIn } = useAccount();
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!signedIn) return;
    let live = true;
    const load = () => {
      if (document.visibilityState !== 'visible') return;
      void fetch('/api/friends').then((r) => (r.ok ? r.json() : null)).then((j: { incoming: unknown[]; challenges: unknown[]; turns?: number } | null) => { if (live && j) setN(j.incoming.length + j.challenges.length + (j.turns ?? 0)); }).catch(() => undefined);
    };
    const first = setTimeout(load, 0);
    const i = setInterval(load, 60_000);
    return () => { live = false; clearTimeout(first); clearInterval(i); };
  }, [signedIn]);
  if (!signedIn) return null;
  return (
    <Link to="/play/friends" className="stat bell" aria-label={n ? t('topbar.bell', { count: n }) : t('topbar.bellNone')}>
      <Icon name="ghanti" size={22} width={4} />{n > 0 && <span className="bell-n">{n}</span>}
    </Link>
  );
}

type Section = 'today' | 'learn' | 'train' | 'play' | 'analyze' | 'friends' | 'me';

/** Which menu entry a page belongs to, so inner pages keep their section lit. */
function sectionOf(path: string): Section {
  if (path === '/') return 'today';
  if (/^\/(learn|lesson|unit|what-is-chess|concepts|imbalances|heritage)/.test(path)) return 'learn';
  if (/^\/(analyze|train\/(analysis|studies|editor)|play\/(review|history|import))/.test(path)) return 'analyze';
  if (/^\/play\/(friends|clubs|races|leaderboard)/.test(path)) return 'friends';
  if (path.startsWith('/train')) return 'train';
  if (/^\/(play|g\/)/.test(path)) return 'play';
  return 'me';
}

const NAV_ICON: Record<Section, IconName> = { today: 'diya', learn: 'kitaab', train: 'goti', play: 'patang', analyze: 'board', friends: 'chai', me: 'person' };

/** A menu entry's picture: Me shows your own photo or avatar once you have one. */
function NavIcon({ id, size }: { id: Section; size: number }) {
  const { avatar } = useProfile();
  return id === 'me' && avatar ? <Avatar avatar={avatar} size={size + 2} /> : <Icon name={NAV_ICON[id]} size={size} width={3.2} />;
}

function TabBar() {
  const { t } = useTranslation();
  const here = sectionOf(useLocation().pathname);
  const tabs: { id: Section; to: string; label: string }[] = [
    { id: 'today', to: '/', label: t('tab.today') },
    { id: 'learn', to: '/learn', label: t('tab.learn') },
    { id: 'train', to: '/train', label: t('tab.train') },
    { id: 'play', to: '/play', label: t('tab.play') },
    { id: 'analyze', to: '/analyze', label: t('tab.analyze') },
    { id: 'me', to: '/me', label: t('tab.me') },
  ];
  return (
    <nav className="tabbar" aria-label={t('app.name')}>
      <div className="column">
        {tabs.map((tab) => {
          const on = tab.id === here || (tab.id === 'play' && here === 'friends');
          return (
            <Link key={tab.id} to={tab.to} aria-label={tab.label} aria-current={on ? 'page' : undefined} className={`tab${on ? ' active' : ''}`}>
              <NavIcon id={tab.id} size={30} />
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

/** The left menu on wide screens (canvas D1 to D6). Phones and tablets use the top bar and bottom tabs instead. */
function SideNav() {
  const { t } = useTranslation();
  const here = sectionOf(useLocation().pathname);
  const items: [Section, string][] = [['today', '/'], ['learn', '/learn'], ['train', '/train'], ['play', '/play'], ['analyze', '/analyze'], ['friends', '/play/friends'], ['me', '/me']];
  return (
    <nav className="sidenav" aria-label={t('app.name')}>
      <Link className="sidenav-brand" to="/"><img src="/icons/logo.svg" alt="" width="32" height="32" /><span>{t('app.name')}</span></Link>
      {items.map(([id, to]) => <Link key={id} className="sidenav-item" to={to} aria-current={id === here ? 'page' : undefined}><NavIcon id={id} size={26} />{t(id === 'friends' ? 'nav.friends' : `tab.${id}`)}</Link>)}
      <Stats />
      <p className="sidenav-sheru"><img className="sheru-av" src="/art/sheru-avatar.png" alt="" width="36" height="36" /><span className="tiny muted">{t('nav.sheru')}</span></p>
    </nav>
  );
}

/** Around every screen: a new page opens at its top, and Back returns to where you were. */
export const Root = () => <><ScrollRestoration /><Outlet /></>;

/** Frame for Home, Practice and Profile: top bar, content column, bottom tabs. */
/** What index.html shows before the app starts, kept up while the first page is fetched. */
export function Boot() {
  const { t } = useTranslation();
  return <div className="boot"><img src="/icons/logo.svg" alt={t('app.name')} width="72" height="72" /></div>;
}

export function AppShell() {
  const { pathname, search } = useLocation();
  useEffect(() => noteTab(pathname + search), [pathname, search]);
  const { signedIn } = useAccount();
  const settings = useLiveQuery(async () => (await db.settings.get('main')) ?? null, []);
  const online = useOnline();
  const { t } = useTranslation();
  let seen = '1';
  try { seen = localStorage.getItem(INTRO_KEY) ?? ''; } catch { /* storage blocked: skip the intro */ }
  // a first-time visitor who has not signed in or set up a level meets the swipeable intro once
  if (pathname === '/' && !signedIn && !seen && settings !== undefined && !settings?.onboarded) return <Navigate to="/welcome" replace />;
  return (
    <div className="app-frame has-side has-tabs">
      <SideNav />
      <TopBar />
      <main className="app-main">
        <div className="column">
          {!online && <p className="offline-note" role="status">{t('offline.note')}</p>}
          <Outlet />
        </div>
      </main>
      <TabBar />
    </div>
  );
}

/**
 * Frame for inner pages. `nav`: 'tabs' keeps the bottom tabs; 'tall' keeps them only when the phone is tall enough
 * for the board and the tabs; 'side' is a game or exam (menu on wide screens only); 'none' is the first minute.
 */
function Frame({ nav, wide = false }: { nav: 'tabs' | 'tall' | 'side' | 'none'; wide?: boolean }) {
  return (
    <div className={`app-frame${nav === 'none' ? '' : ' has-side'}${nav === 'tabs' ? ' has-tabs' : nav === 'tall' ? ' tall-tabs' : ''}`}>
      {nav !== 'none' && <SideNav />}
      <main className={wide ? 'column' : 'column narrow'}>
        <Outlet />
      </main>
      {(nav === 'tabs' || nav === 'tall') && <TabBar />}
    </div>
  );
}

export const FullScreen = () => <Frame nav="none" />;
export const TabPage = () => <Frame nav="tabs" />;
export const TabPageWide = () => <Frame nav="tabs" wide />;
export const BoardPage = () => <Frame nav="tall" />;
export const BoardPageWide = () => <Frame nav="tall" wide />;
export const PlayPage = () => <Frame nav="side" />;
export const PlayPageWide = () => <Frame nav="side" wide />;
