import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { TopBack } from '../ui/TopBack';
import { db } from '../progress/db';
import { today } from '../progress/clock';
import { loadPlacement, type PuzzleItem } from '../puzzles/store';
import { pickDaily } from '../puzzles/daily';
import { Session } from './PuzzlePlay';

/** Level to draw today's puzzle from: the player's start level, or 1. */
export async function loadDaily(): Promise<PuzzleItem | null> {
  const [pool, settings] = await Promise.all([loadPlacement(), db.settings.get('main')]);
  const level = settings?.startLevel ?? 1;
  return pickDaily(pool[level] ?? pool[1] ?? [], today());
}

export default function DailyPuzzle() {
  const { t } = useTranslation();
  const [state, setState] = useState<'loading' | 'failed' | PuzzleItem>('loading');
  useEffect(() => {
    let live = true;
    loadDaily().then((p) => live && setState(p ?? 'failed')).catch(() => live && setState('failed'));
    return () => { live = false; };
  }, []);
  const title = t('train.daily.title');
  if (state === 'loading') return <div className="fit-screen"><TopBack to="/train" title={title} preview={false} /><p className="muted" role="status">{t('train.loading')}</p></div>;
  if (state === 'failed') return <div className="fit-screen"><TopBack to="/train" title={title} preview={false} /><p>{t('train.loadError')}</p></div>;
  return <Session backTo="/train" backLabel={t('puzzle.backTrain')} title={title} set={[state]} />;
}
