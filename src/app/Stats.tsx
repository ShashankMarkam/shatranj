import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../progress/db';
import { CLOCK_EVENT, today } from '../progress/clock';
import { displayStreak } from '../progress/streak';
import { Icon } from './Icon';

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

/** Streak, points and today's goal, straight from this device. */
function useTodayStats() {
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
      done: (daily.find((d) => d.date === day)?.lessons ?? 0) + Math.floor((daily.find((d) => d.date === day)?.puzzles ?? 0) / 10) + Math.floor((daily.find((d) => d.date === day)?.reviews ?? 0) / 10),
      goal: settings?.dailyGoal ?? 1,
    };
  }, [tick]);
  return stats ?? { streak: 0, xp: 0, done: 0, goal: 1 };
}

/** Today's goal as a ring: in the side menu on wide screens, and on the streak page. */
export function GoalStat() {
  const { t } = useTranslation();
  const s = useTodayStats();
  return (
    <Link to="/me?tab=settings" className="stat goal" aria-label={t('topbar.goal', { done: s.done, goal: s.goal })} title={t('topbar.goal.tip')}>
      <GoalRing done={s.done} goal={s.goal} /> {s.done}/{s.goal}
    </Link>
  );
}

/** The streak flame and its day count: in the top bar of every screen. */
export function StreakStat() {
  const { t } = useTranslation();
  const { streak } = useTodayStats();
  return (
    <Link to="/me/streak" className="stat streak" aria-label={t('topbar.streak', { count: streak })} title={t('topbar.streak.tip')}>
      <Icon name="flame" days={streak} size={28} /><strong className="num">{streak}</strong>
    </Link>
  );
}

/** XP and today's goal, in the side menu on wide screens. */
export function Stats() {
  const { t, i18n } = useTranslation();
  const s = useTodayStats();
  return (
    <>
        <Link to="/me/stamps" className="stat xp" aria-label={t('topbar.xp', { count: s.xp })} title={t('topbar.xp.tip')}>
          <Icon name="sparkle" size={20} width={4} /> {s.xp < 10000 ? s.xp : new Intl.NumberFormat(i18n.language, { notation: 'compact', maximumFractionDigits: 1 }).format(s.xp)}
        </Link>
        <GoalStat />
    </>
  );
}
