import { useEffect, useState } from 'react';
import { loadOpenings, type OpeningsData } from './data';

export function useOpenings() {
  const [data, setData] = useState<OpeningsData | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    loadOpenings().then((d) => live && setData(d)).catch(() => live && setFailed(true));
    return () => { live = false; };
  }, [attempt]);
  return { data, failed, retry: () => { setFailed(false); setAttempt((a) => a + 1); } };
}
