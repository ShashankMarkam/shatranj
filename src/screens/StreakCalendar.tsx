import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../progress/db';
import { today } from '../progress/clock';
import { addMonths } from '../progress/goal';
import { dayCounts, monthCells } from '../progress/week';
import { Ctl } from './gameParts';

const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;

/** A month of practice: days that counted, days a freeze covered, and runs joined into one band. */
export function StreakCalendar() {
  const { t, i18n } = useTranslation();
  const now = today();
  const [month, setMonth] = useState(now.slice(0, 7));
  const data = useLiveQuery(async () => {
    const [daily, streak] = await Promise.all([db.daily.toArray(), db.streak.get('main')]);
    return { done: new Set(daily.filter(dayCounts).map((d) => d.date)), frozen: new Set(streak?.freezeUsedDates ?? []), first: daily.map((d) => d.date).sort()[0] ?? now };
  }, []);
  const cells = monthCells(month);
  const kept = (d: string | null | undefined) => !!d && !!data && (data.done.has(d) || data.frozen.has(d));
  const move = (n: number) => setMonth(addMonths(`${month}-01`, n).slice(0, 7));
  const locale = i18n.language === 'hi' ? 'hi-IN' : 'en-GB';
  const named = (d: string, o: Intl.DateTimeFormatOptions) => new Date(`${d}T12:00:00`).toLocaleDateString(locale, o);
  const days = cells.filter((d) => d && data?.done.has(d)).length;
  return (
    <section className="card cal" aria-label={t('cal.title')}>
      <header>
        <h2 aria-live="polite">{named(`${month}-01`, { month: 'long', year: 'numeric' })}</h2>
        <span className="muted small num">{t('cal.days', { count: days })}</span>
        <Ctl icon="prev" label={t('cal.prev')} disabled={!data || month <= data.first.slice(0, 7)} onClick={() => move(-1)} />
        <Ctl icon="fwd" label={t('cal.next')} disabled={month >= now.slice(0, 7)} onClick={() => move(1)} />
      </header>
      <ol className="cal-names" aria-hidden="true">{DAYS.map((d) => <li key={d}>{t(`day.${d}`)}</li>)}</ol>
      <ol className="cal-days">
        {cells.map((d, i) => {
          if (!d) return <li key={i} aria-hidden="true" />;
          const frozen = !!data?.frozen.has(d) && !data.done.has(d);
          const on = kept(d);
          const cls = [on && 'on', frozen && 'frozen', d === now && 'today', d > now && 'later', on && i % 7 > 0 && kept(cells[i - 1]) && 'l', on && i % 7 < 6 && kept(cells[i + 1]) && 'r'].filter(Boolean).join(' ');
          return <li key={i} className={cls} aria-current={d === now ? 'date' : undefined}><span className="num" aria-label={`${named(d, { day: 'numeric', month: 'long' })}${on ? `, ${t(frozen ? 'cal.frozen' : 'cal.done')}` : ''}`}>{i - cells.indexOf(`${month}-01`) + 1}</span></li>;
        })}
      </ol>
      {cells.some((d) => d && data?.frozen.has(d)) && <p className="cal-key muted tiny"><i className="on" /> {t('cal.done')} <i className="frozen" /> {t('cal.frozen')}</p>}
    </section>
  );
}
