import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../progress/db';
import { CLOCK_EVENT, dayOffset, setDayOffset, today } from '../progress/clock';
import { displayStreak } from '../progress/streak';
import { addDailyActivity } from '../progress/recordLesson';

/** Developer-only panel (hidden in production builds): move the app's date to see the streak and freeze rules work. */
export function DebugClock() {
  const { t } = useTranslation();
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const on = () => setTick((n) => n + 1);
    window.addEventListener(CLOCK_EVENT, on);
    return () => window.removeEventListener(CLOCK_EVENT, on);
  }, []);
  const streak = useLiveQuery(() => db.streak.get('main'), [tick]);
  if (!import.meta.env.DEV) return null;
  const day = today();
  return (
    <div className="panel-card debug-clock">
      <h2>{t('debug.title')}</h2>
      <p>{t('debug.today')}: <b data-testid="debug-today">{day}</b></p>
      <p className="small" data-testid="debug-state">
        {t('debug.state', { current: streak?.current ?? 0, shown: displayStreak(streak, day), best: streak?.best ?? 0, freezes: streak?.freezes ?? 0, last: streak?.lastActiveDate ?? '–' })}
      </p>
      <div className="grid2">
        <button type="button" className="btn secondary compact" onClick={() => setDayOffset(dayOffset() + 1)}>{t('debug.nextDay')}</button>
        <button type="button" className="btn secondary compact" onClick={() => setDayOffset(dayOffset() + 2)}>{t('debug.skipDay')}</button>
        <button type="button" className="btn secondary compact" onClick={() => void addDailyActivity({ lessons: 1 }, true).then(() => setTick((n) => n + 1))}>{t('debug.record')}</button>
        <button type="button" className="btn secondary compact" onClick={() => setDayOffset(0)}>{t('debug.reset')}</button>
      </div>
    </div>
  );
}
