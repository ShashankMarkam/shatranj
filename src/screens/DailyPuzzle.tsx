import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { db } from '../progress/db';
import { today } from '../progress/clock';
import { showDate } from '../progress/dates';
import { Link, useSearchParams } from 'react-router';
import { loadPlacement, type PuzzleItem } from '../puzzles/store';
import { dailyChoice } from '../puzzles/daily';
import { Session } from './PuzzlePlay';
import { TopBack } from '../ui/TopBack';
import { LoadFailed, Loading } from '../ui/Loading';

/** Level to draw today's puzzle from: the player's start level, or 1. */
export async function loadDaily(date: string = today()): Promise<PuzzleItem | null> {
  const [pool, settings] = await Promise.all([loadPlacement(), db.settings.get('main')]);
  const level = settings?.startLevel ?? 1;
  return dailyChoice(pool[level] ?? pool[1] ?? [], date,true);
}

export default function DailyPuzzle() {
  const [params] = useSearchParams();
  const asked = params.get('date') ?? '';
  // only a real past day: a made-up or future one falls back to today
  const day = new Date(`${asked}T00:00:00Z`);
  const real = /^\d{4}-\d{2}-\d{2}$/.test(asked) && !Number.isNaN(day.getTime()) && day.toISOString().startsWith(asked); // not 31 February
  const date = real && asked <= today() ? asked : today();
  return <DailyRun key={date} date={date} />;
}

function DailyRun({date}:{date:string}) {
  const { t, i18n } = useTranslation();
  const [state, setState] = useState<'loading' | 'failed' | 'done' | 'empty' | PuzzleItem>('loading');
  useEffect(() => {
    let live = true;
    loadDaily(date).then(async p => { const attempted=p && await db.puzzleLog.where('puzzleId').equals(p.id).count(); if(live)setState(!p?'empty':attempted?'done':p); }).catch(() => live && setState('failed'));
    return () => { live = false; };
  }, [date]);
  const past = date !== today();
  const title = past ? showDate(date, i18n.language) : t('train.daily.title');
  if (state === 'loading') return <Loading to="/train" title={title} />;
  if (state === 'failed') return <LoadFailed to="/train" title={title} />;
  if(state==='done'||state==='empty')return <section className='pg'><TopBack to='/train' title={title}/><p>{t(state==='done'?'overhaul.dailyDone':'overhaul.noFresh')}</p><Link className='btn' to='/train/missed'>{t('overhaul.fixNow')}</Link></section>;
  return <Session key={date} backTo={past ? '/train/daily' : '/train'} backLabel={t(past ? 'daily.past' : 'puzzle.backTrain')} title={title} set={[state]} />;
}
