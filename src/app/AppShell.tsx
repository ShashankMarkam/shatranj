import { useSettings } from '../progress/settings';
import { Suspense, lazy, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, Navigate, Outlet, useLocation, useNavigation, useNavigationType, ScrollRestoration } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../progress/db';
import { CLOCK_EVENT, today } from '../progress/clock';
import { displayStreak } from '../progress/streak';
import { Icon, type IconName } from './Icon';
import { Ico } from '../ui/Ico';
import { usePrefs } from '../prefs/prefs';
import { useAccount } from '../sync/account';
import { Avatar, useProfile } from '../profile/profile';
import { INTRO_KEY } from '../screens/Welcome';
import { useOnline } from './install';
import { dueCount } from '../review/queue';
import { noteTab } from './back';
import { inboxCount, useInbox } from '../live/inbox';

const Notifications = lazy(() => import('../screens/Notifications'));

/** Set on the menu's own links: only a switch between main tabs plays the entry motion. */
const FROM_MENU = { menu: true };
/** Pages whose own tabs switch in place: moving between them should not replay anything. */
const TABBED = ['/play', '/play/friends', '/play/clubs', '/me'];
function useEnter(): string {
  const { pathname, state } = useLocation();
  const type = useNavigationType();
  if (type !== 'POP' && (state as typeof FROM_MENU | null)?.menu) return type === 'PUSH' ? ' enter' : '';
  // switching parts of one club is a tab switch too
  return type !== 'POP' && (TABBED.includes(pathname) || (type === 'REPLACE' && pathname.startsWith('/play/clubs/'))) ? ' still' : '';
}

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

/** Streak, points and today's goal. In the top bar on phones, in the side menu on wide screens. */
function Stats() {
  const { t, i18n } = useTranslation();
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
    <>
      <Link to="/me/streak" className={`stat streak${s.streak === 0 ? ' at-risk' : ''}`} aria-label={t('topbar.streak', { count: s.streak })} title={t('topbar.streak.tip')}>
        <Icon name="diya" size={22} width={4} /> {s.streak}
      </Link>
      <Link to="/me/stamps" className="stat xp" aria-label={t('topbar.xp', { count: s.xp })} title={t('topbar.xp.tip')}>
        <Icon name="sparkle" size={20} width={4} /> {s.xp < 10000 ? s.xp : new Intl.NumberFormat(i18n.language, { notation: 'compact', maximumFractionDigits: 1 }).format(s.xp)}
      </Link>
      <Link to="/me?tab=settings" className="stat goal" aria-label={t('topbar.goal', { done: s.done, goal: s.goal })} title={t('topbar.goal.tip')}>
        <GoalRing done={s.done} goal={s.goal} /> {s.done}/{s.goal}
      </Link>
    </>
  );
}

/** `quiet` is for inner pages: the logo and the bell, without the counters. */
function TopBar({ quiet = false }: { quiet?: boolean }) {
  const { t } = useTranslation();
  return (
    <header className="topbar">
      <div className="column">
        <Link className="brand" to="/" title={t('topbar.brand')}><img src="/icons/logo.svg" alt="" width="28" height="28" /><span>{t('app.name')}</span></Link>
        <div className="stats">{!quiet && <Stats />}<SearchButton /><Bell /></div>
      </div>
    </header>
  );
}

function SearchButton() {
  const { t } = useTranslation();
  return <Link className="stat" to="/search" aria-label={t('search.title')} title={t('search.title')}><Ico name="search" size={22} /></Link>;
}

/** What is waiting for you: requests, challenges, games and reviews. Opens the list. */
function Bell() {
  const { t } = useTranslation();
  const { signedIn } = useAccount();
  const all = useInbox(signedIn);
  const { notifyFriends, notifyReviews } = usePrefs();
  // switched off: friend requests and challenges, or review reminders, stop counting and stop being listed
  const inbox = all && !notifyFriends ? { ...all, incoming: [], challenges: [] } : all;
  const waiting = useLiveQuery(dueCount, []) ?? 0;
  const due = notifyReviews ? waiting : 0;
  const [open, setOpen] = useState(false);
  const n = inboxCount(inbox) + (due > 0 ? 1 : 0);
  const label = n ? t('topbar.bell', { count: n }) : t('topbar.bellNone');
  return (
    <>
      <button type="button" className="stat bell" aria-label={label} title={label} aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <Icon name="ghanti" size={22} width={4} />{n > 0 && <span className="bell-n">{n > 9 ? '9+' : n}</span>}
      </button>
      {/* outside the bar, which would otherwise keep the sheet under the bottom tabs */}
      {open && createPortal(<Suspense fallback={null}><Notifications inbox={inbox} due={due} signedIn={signedIn} onClose={() => setOpen(false)} /></Suspense>, document.body)}
    </>
  );
}

/** A thin line across the top while the next page is still downloading, so a tap on a slow connection is never silent. */
function Going() {
  return useNavigation().state === 'loading' ? <span className="going" aria-hidden="true" /> : null;
}

type Section = 'today' | 'learn' | 'train' | 'play' | 'analyze' | 'friends' | 'me';

/** Which menu entry a page belongs to, so inner pages keep their section lit. */
function sectionOf(path: string): Section {
  if (path === '/' || path === '/search') return 'today';
  if (/^\/(learn|lesson|unit|what-is-chess|concepts|imbalances|heritage)/.test(path)) return 'learn';
  if (/^\/(analyze|train\/(analysis|studies|editor)|play\/(review|history|import))/.test(path)) return 'analyze';
  if (/^\/(play\/(friends|clubs|races|leaderboard)|u\/)/.test(path)) return 'friends';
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
            <Link key={tab.id} to={tab.to} state={FROM_MENU} aria-label={tab.label} aria-current={on ? 'page' : undefined} className={`tab${on ? ' active' : ''}`}>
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
      <div className="sidenav-top"><Link className="sidenav-brand" to="/"><img src="/icons/logo.svg" alt="" width="32" height="32" /><span>{t('app.name')}</span></Link><SearchButton /><Bell /></div>
      {items.map(([id, to]) => <Link key={id} className="sidenav-item" to={to} state={FROM_MENU} aria-current={id === here ? 'page' : undefined}><NavIcon id={id} size={26} />{t(id === 'friends' ? 'nav.friends' : `tab.${id}`)}</Link>)}
      <div className="stats"><Stats /></div>
    </nav>
  );
}

/** Around every screen: a new page opens at its top, and Back returns to where you were. */
// every fresh page load has the key 'default', so keep those positions apart by address
export const Root = () => <><Going />
      <ScrollRestoration getKey={(l) => (l.key === 'default' ? l.pathname : l.key)} /><Outlet /></>;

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
  const settings = useSettings();
  const online = useOnline();
  const enter = useEnter();
  const { t } = useTranslation();
  let seen = '1';
  try { seen = localStorage.getItem(INTRO_KEY) ?? ''; } catch { /* storage blocked: skip the intro */ }
  // a first-time visitor who has not signed in or set up a level meets the swipeable intro once
  if (pathname === '/' && !signedIn && !seen && settings !== undefined && !settings?.onboarded) return <Navigate to="/welcome" replace />;
  return (
    <div className="app-frame has-side has-tabs">
      <SideNav />
      <TopBar />
      <main className={`app-main${enter}`}>
        <div className="column">
          {!online && <p className="offline-note" role="status">{t('offline.note')}</p>}
          <Outlet />
        </div>
      </main>
      <TabBar />
    </div>
  );
}

/** Frame for inner pages: the same menus as the main tabs. Only the first minute, before a level is chosen, goes without. */
function Frame({ wide = false, bare = false }: { wide?: boolean; bare?: boolean }) {
  const enter = useEnter();
  return (
    <div className={`app-frame${bare ? '' : ' has-side has-tabs'}`}>
      {!bare && <SideNav />}
      {!bare && <TopBar quiet />}
      <main className={`column${wide ? '' : ' narrow'}${enter}`}>
        <Outlet />
      </main>
      {!bare && <TabBar />}
    </div>
  );
}

export function FirstMinute() {
  const settings = useSettings();
  if (settings === undefined) return null; // still loading: guessing would make the menus flicker
  return <Frame bare={!settings?.onboarded} />;
}
export const Inner = () => <Frame />;
export const InnerWide = () => <Frame wide />;
