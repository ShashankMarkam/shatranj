import { useEffect, useState } from 'react';
import { Link, Navigate, NavLink, Outlet, useLocation } from 'react-router';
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

function TopBar() {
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
    <header className="topbar">
      <div className="column">
        <Link className="brand" to="/" title={t('topbar.brand')}>{t('app.name')}</Link>
        <div className="stats">
          <span
            className={`stat streak${s.streak === 0 ? ' at-risk' : ''}`}
            aria-label={t('topbar.streak', { count: s.streak })}
            title={t('topbar.streak.tip')}
          >
            <Icon name="diya" size={22} width={4} /> {s.streak}
          </span>
          <span className="stat xp" aria-label={t('topbar.xp', { count: s.xp })} title={t('topbar.xp.tip')}>
            <Icon name="goti" size={20} width={4} /> {s.xp}
          </span>
          <span className="stat goal" role="img" aria-label={t('topbar.goal', { done: s.done, goal: s.goal })} title={t('topbar.goal.tip')}>
            <GoalRing done={s.done} goal={s.goal} /> {s.done}/{s.goal}
          </span>
          <Bell />
        </div>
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

function TabBar() {
  const { t } = useTranslation();
  const { avatar } = useProfile();
  const tabs = [
    { to: '/', end: true, icon: 'diya' as IconName, label: t('tab.today') },
    { to: '/learn', end: false, icon: 'kitaab' as IconName, label: t('tab.learn') },
    { to: '/train', end: false, icon: 'goti' as IconName, label: t('tab.train') },
    { to: '/play', end: false, icon: 'patang' as IconName, label: t('tab.play') },
    { to: '/analyze', end: false, icon: 'board' as IconName, label: t('tab.analyze') },
    { to: '/me', end: false, icon: 'person' as IconName, label: t('tab.me') },
  ];
  return (
    <nav className="tabbar" aria-label={t('app.name')}>
      <div className="column">
        {tabs.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            end={tab.end}
            aria-label={tab.label}
            className={({ isActive }) => `tab${isActive ? ' active' : ''}`}
          >
            {tab.to === '/me' && avatar ? <Avatar avatar={avatar} size={32} /> : <Icon name={tab.icon} size={30} width={3.2} />}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}

/** Frame for Home, Practice and Profile: top bar, content column, bottom tabs. */
export function AppShell() {
  const { pathname } = useLocation();
  const { signedIn } = useAccount();
  const settings = useLiveQuery(async () => (await db.settings.get('main')) ?? null, []);
  const online = useOnline();
  const { t } = useTranslation();
  let seen = '1';
  try { seen = localStorage.getItem(INTRO_KEY) ?? ''; } catch { /* storage blocked: skip the intro */ }
  // a first-time visitor who has not signed in or set up a level meets the swipeable intro once
  if (pathname === '/' && !signedIn && !seen && settings !== undefined && !settings?.onboarded) return <Navigate to="/welcome" replace />;
  return (
    <div className="app-frame">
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

/** Frame for full-screen flows (onboarding, lessons): no tab bar. */
export function FullScreen() {
  return (
    <div className="app-frame">
      <main className="column narrow">
        <Outlet />
      </main>
    </div>
  );
}

/** Full-screen frame that keeps the wide desktop column (bot game, game review). */
export function FullScreenWide() {
  return (
    <div className="app-frame">
      <main className="column">
        <Outlet />
      </main>
    </div>
  );
}
