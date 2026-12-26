import { useEffect, useState } from 'react';
import { loadOpenings, type OpeningsData } from './data';

export function useOpenings() {
  const [data, setData] = useState<OpeningsData | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    loadOpenings().then((d) => live && setData(d)).catch(() => live && setFailed(true));
    return () => { live = false; };
  }, []);
  return { data, failed };
}
