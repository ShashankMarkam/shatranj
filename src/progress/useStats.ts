import { useEffect, useState } from 'react';
import { useKeptQuery } from '../ui/useKeptQuery';
import { db } from './db';
import { CLOCK_EVENT, today } from './clock';
import { displayStreak } from './streak';
import { dayCounts, weekDates } from './week';

export interface Stats {
  streak: number;
  best: number;
  freezes: number;
  xp: number;
  lessons: number;
  week: boolean[];
  todayIndex: number;
}

const EMPTY: Stats = { streak: 0, best: 0, freezes: 0, xp: 0, lessons: 0, week: Array(7).fill(false), todayIndex: 0 };

/** Real progress numbers for Today and Me. Re-reads when the saved data changes or the dev date panel moves "today". */
export function useStats(): Stats {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const on = () => setTick((n) => n + 1);
    window.addEventListener(CLOCK_EVENT, on);
    return () => window.removeEventListener(CLOCK_EVENT, on);
  }, []);
  const stats = useKeptQuery('stats', async () => {
    const [streak, daily, progress] = await Promise.all([db.streak.get('main'), db.daily.toArray(), db.progress.count()]);
    const day = today();
    const { dates, todayIndex } = weekDates(day);
    return {
      streak: displayStreak(streak, day),
      best: streak?.best ?? 0,
      freezes: streak?.freezes ?? 0,
      xp: daily.reduce((n, d) => n + d.xp, 0),
      lessons: progress,
      week: dates.map((dt) => dayCounts(daily.find((r) => r.date === dt))),
      todayIndex,
    } satisfies Stats;
  }, [tick]);
  return stats ?? EMPTY;
}
