import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { TopBack } from '../ui/TopBack';
import { Ico } from '../ui/Ico';
import { Loading } from '../ui/Loading';
import { db } from '../progress/db';
import { today } from '../progress/clock';
import { localDate, showDate } from '../progress/dates';
import { loadPlacement } from '../puzzles/store';
import { pickDaily } from '../puzzles/daily';

const DAYS = 30;

/** The last thirty daily puzzles, with a tick on the ones you solved. */
export default function DailyArchive() {
  const { t, i18n } = useTranslation();
  const [days, setDays] = useState<{ date: string; done: boolean }[] | null>(null);
  useEffect(() => {
    let live = true;
    void Promise.all([loadPlacement(), db.settings.get('main'), db.puzzleLog.toArray()]).then(([pool, settings, log]) => {
      const list = pool[settings?.startLevel ?? 1] ?? pool[1] ?? [];
      const solved = new Set(log.filter((r) => r.correct).map((r) => r.puzzleId));
      const noon = new Date(`${today()}T12:00:00`).getTime();
      if (live) setDays(Array.from({ length: DAYS }, (_, i) => {
        const date = localDate(new Date(noon - i * 86_400_000));
        const p = pickDaily(list, date);
        return { date, done: !!p && solved.has(p.id) };
      }));
    }).catch(() => live && setDays([]));
    return () => { live = false; };
  }, []);
  const title = t('daily.past');
  if (!days) return <Loading to="/train" title={title} />;
  return (
    <section className="page">
      <TopBack to="/train" title={title} />
      {!days.length && <p>{t('train.loadError')}</p>}
      <ul className="day-grid">
        {days.map((d) => (
          <li key={d.date}>
            <Link to={`/train/puzzle?date=${d.date}`} className={d.done ? 'done' : ''} aria-label={`${showDate(d.date, i18n.language)}${d.done ? `, ${t('td.done')}` : ''}`}>
              <b>{Number(d.date.slice(8))}</b><span>{showDate(d.date, i18n.language, { month: 'short' })}</span>
              {d.done && <Ico name="check" size={14} />}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
