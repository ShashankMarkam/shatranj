import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useLiveQuery } from 'dexie-react-hooks';
import { Icon } from '../app/Icon';
import { TopBack } from '../ui/TopBack';
import { LoadFailed, Loading } from '../ui/Loading';
import { db } from '../progress/db';
import { today } from '../progress/clock';
import { localDate, showDate } from '../progress/dates';
import { addMonths } from '../progress/goal';
import { monthCells } from '../progress/week';
import { loadPlacement } from '../puzzles/store';
import { pickDaily } from '../puzzles/daily';
import { Ctl } from './gameParts';

const DAYS = 30;
const WEEK = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;

/** The daily puzzles of the last thirty days as a month calendar: solved days are lit, and a run of them joins into one band. */
export default function DailyArchive() {
  const { t, i18n } = useTranslation();
  const now = today();
  const [month, setMonth] = useState(now.slice(0, 7));
  const [days, setDays] = useState<Map<string, boolean> | null>(null);
  const streak = useLiveQuery(async () => (await db.streak.get('main'))?.current ?? 0, []);
  useEffect(() => {
    let live = true;
    void Promise.all([loadPlacement(), db.settings.get('main'), db.puzzleLog.toArray(), db.meta.where("key").startsWith("daily-puzzle:").toArray()]).then(([pool, settings, log, assigned]) => {
      const list = pool[settings?.startLevel ?? 1] ?? pool[1] ?? [];
      const solved = new Set(log.filter((r) => r.correct).map((r) => r.puzzleId));
      const noon = new Date(`${today()}T12:00:00`).getTime();
      if (live) setDays(new Map(Array.from({ length: DAYS }, (_, i) => {
        const date = localDate(new Date(noon - i * 86_400_000));
        const saved = assigned.find(r=>r.key==="daily-puzzle:"+date);
        const p = saved ? JSON.parse(saved.value) as {id:string} : pickDaily(list, date);
        return [date, !!p && solved.has(p.id)];
      })));
    }).catch(() => live && setDays(new Map()));
    return () => { live = false; };
  }, []);
  const title = t('daily.past');
  if (!days) return <Loading to="/train" title={title} />;
  const cells = monthCells(month);
  const first = [...days.keys()].sort()[0] ?? now;
  const done = (d: string | null | undefined) => !!d && !!days.get(d);
  const move = (n: number) => setMonth(addMonths(`${month}-01`, n).slice(0, 7));
  const named = new Date(`${month}-01T12:00:00`).toLocaleDateString(i18n.language === 'hi' ? 'hi-IN' : 'en-GB', { month: 'long', year: 'numeric' });
  const count = cells.filter(done).length;
  return (
    <section className="page daily-past">
      <TopBack to="/train" title={title} />
      {!days.size && <LoadFailed />}
      <div className="dp-hero">
        <p><b className="num">{streak ?? 0}</b><span>{t('daily.streak', { count: streak ?? 0 })}</span></p>
        <Icon name="calendar" size={84} />
      </div>
      <section className="card cal" aria-label={title}>
        <header>
          <h2 aria-live="polite">{named}</h2>
          <span className="muted small num">{t('daily.solvedN', { count })}</span>
          <Ctl icon="prev" label={t('cal.prev')} disabled={month <= first.slice(0, 7)} onClick={() => move(-1)} />
          <Ctl icon="fwd" label={t('cal.next')} disabled={month >= now.slice(0, 7)} onClick={() => move(1)} />
        </header>
        <ol className="cal-names" aria-hidden="true">{WEEK.map((d) => <li key={d}>{t(`day.${d}`)}</li>)}</ol>
        <ol className="cal-days">
          {cells.map((d, i) => {
            if (!d) return <li key={i} aria-hidden="true" />;
            const on = done(d), open = days.has(d);
            const cls = [on && 'on', d === now && 'today', !open && 'later', on && i % 7 > 0 && done(cells[i - 1]) && 'l', on && i % 7 < 6 && done(cells[i + 1]) && 'r'].filter(Boolean).join(' ');
            const n = i - cells.indexOf(`${month}-01`) + 1;
            return (
              <li key={i} className={cls}>
                {open ? <Link className="num" to={`/train/puzzle?date=${d}`} aria-current={d === now ? 'date' : undefined} aria-label={`${showDate(d, i18n.language)}${on ? `, ${t('td.done')}` : ''}`}>{n}</Link> : <span className="num">{n}</span>}
              </li>
            );
          })}
        </ol>
      </section>
      <p className="muted small center">{t('daily.hint')}</p>
    </section>
  );
}
