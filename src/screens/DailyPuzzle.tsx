import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { TopBack } from '../ui/TopBack';
import { db } from '../progress/db';
import { today } from '../progress/clock';
import { showDate } from '../progress/dates';
import { useSearchParams } from 'react-router';
import { loadPlacement, type PuzzleItem } from '../puzzles/store';
import { pickDaily } from '../puzzles/daily';
import { Session } from './PuzzlePlay';
import { Loading } from '../ui/Loading';

/** Level to draw today's puzzle from: the player's start level, or 1. */
export async function loadDaily(date: string = today()): Promise<PuzzleItem | null> {
  const [pool, settings] = await Promise.all([loadPlacement(), db.settings.get('main')]);
  const level = settings?.startLevel ?? 1;
  return pickDaily(pool[level] ?? pool[1] ?? [], date);
}

export default function DailyPuzzle() {
  const { t, i18n } = useTranslation();
  const [params] = useSearchParams();
  const asked = params.get('date') ?? '';
  // only a real past day: a made-up or future one falls back to today
  const date = /^\d{4}-\d{2}-\d{2}$/.test(asked) && asked <= today() ? asked : today();
  const [state, setState] = useState<'loading' | 'failed' | PuzzleItem>('loading');
  useEffect(() => {
    let live = true;
    loadDaily(date).then((p) => live && setState(p ?? 'failed')).catch(() => live && setState('failed'));
    return () => { live = false; };
  }, [date]);
  const past = date !== today();
  const title = past ? showDate(date, i18n.language) : t('train.daily.title');
  if (state === 'loading') return <Loading to="/train" title={title} />;
  if (state === 'failed') return <div className="fit-screen"><TopBack to="/train" title={title} /><p>{t('train.loadError')}</p></div>;
  return <Session key={date} backTo={past ? '/train/daily' : '/train'} backLabel={t(past ? 'daily.past' : 'puzzle.backTrain')} title={title} set={[state]} />;
}
