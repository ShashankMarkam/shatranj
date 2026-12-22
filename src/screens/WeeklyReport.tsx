import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { TopBack } from '../ui/TopBack';
import { Icon } from '../app/Icon';
import { db } from '../progress/db';
import { habitOf, loadWeek } from '../progress/weekly';
import { goalProgress } from '../progress/goal';
import { useSelfRating } from '../rating/self';

/** This week in three wins, one habit and your goal, as a card you can send on WhatsApp. */
export default function WeeklyReport() {
  const { t, i18n } = useTranslation();
  const self = useSelfRating();
  const w = useLiveQuery(loadWeek, []);
  const goal = useLiveQuery(async () => (await db.settings.get('main'))?.goal ?? null, []);
  if (!w) return <div className="stack"><TopBack to="/me" title={t('week.title')} /><p className="muted" role="status">{t('train.loading')}</p></div>;

  const wins: string[] = [];
  if (w.accNow !== null && w.accBefore !== null && w.accNow > w.accBefore) wins.push(t('week.win.accuracy', { a: w.accBefore, b: w.accNow }));
  if (w.games > 0 && w.wins > 0) wins.push(t('week.win.games', { w: w.wins, n: w.games }));
  if (w.days >= 2) wins.push(t('week.win.days', { n: w.days }));
  if (w.lessons > 0) wins.push(t('week.win.lessons', { count: w.lessons }));
  if (w.puzzles > 0) wins.push(t('week.win.puzzles', { count: w.puzzles }));
  const shown = wins.slice(0, 3);
  const habit = habitOf(w);
  const gp = goal ? goalProgress(goal, self.rating, new Date()) : null;
  const date = (iso: string) => new Intl.DateTimeFormat(i18n.language, { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(`${iso}T00:00:00`));
  const text = t('week.shareText', { days: w.days, lessons: w.lessons, puzzles: w.puzzles });
  return (
    <div className="stack">
      <TopBack to="/me" title={t('week.title')} />
      <div className="card stack">
        <h2>{shown.length ? t('week.good') : t('week.quiet')}</h2>
        {shown.length > 0 && (
          <>
            <p className="eyebrow">{t('week.wins')}</p>
            <ul className="stack tight">{shown.map((x) => <li key={x}>✓ {x}</li>)}</ul>
          </>
        )}
        <p className="eyebrow">{t('week.habit')}</p>
        <p>{t(`week.habit.${habit}`)}</p>
        {goal && gp && (
          <>
            <p className="eyebrow">{t('week.goalHead')}</p>
            <p>{t('week.goal', { n: goal.target, date: date(goal.by) })}</p>
            <p className="muted small">{t('week.progress', { pct: gp.pct })} {gp.onTrack ? t('week.onTrack') : t('week.behind')}</p>
          </>
        )}
        {!goal && <Link className="btn secondary compact" to="/me/plan">{t('week.setGoal')}</Link>}
      </div>
      <div className="lesson-foot">
        <a className="btn" href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer"><Icon name="link" size={20} /> {t('week.share')}</a>
      </div>
    </div>
  );
}
