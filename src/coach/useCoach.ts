import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { keepPlan, loadCoach, type Coach } from './steps';
import { readMyGames, type Reading } from './scan';

/** What the coach knows today, kept fresh. */
export function useCoach(): Coach | undefined {
  const coach = useLiveQuery(loadCoach, []);
  useEffect(() => { if (coach) void keepPlan(coach.plan); }, [coach]);
  return coach;
}

/** Sheru reads your new games while you are on the page; leaving stops him and he carries on next time. */
export function useReading(): Reading | null {
  const [at, setAt] = useState<Reading | null>(null);
  useEffect(() => {
    let stop: (() => void) | null = null;
    const id = setTimeout(() => { stop = readMyGames(setAt); }, 1500); // the page first, the engine after
    return () => { clearTimeout(id); stop?.(); };
  }, []);
  return at;
}
