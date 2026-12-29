import { useEffect, useState } from 'react';
import { useKeptQuery } from '../ui/useKeptQuery';
import { keepPlan, loadCoach, type Coach } from './steps';
import { readMyGames, type Reading } from './scan';

/** What the coach knows today, kept fresh. */
export function useCoach(): Coach | undefined {
  const coach = useKeptQuery('coach', loadCoach);
  const [remembered] = useState(coach); // only a plan read just now is written down
  useEffect(() => { if (coach && coach !== remembered) void keepPlan(coach.plan); }, [coach, remembered]);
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
