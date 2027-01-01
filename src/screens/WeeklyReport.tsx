import { useTranslation } from 'react-i18next';
import { showDate } from '../progress/dates';
import WeeklyPlan from './WeeklyPlan';
import { useLiveQuery } from 'dexie-react-hooks';
import { TopBack } from '../ui/TopBack';
import { Ico } from '../ui/Ico';
import { useProfile } from '../profile/profile';
import { db } from '../progress/db';
import { habitOf, loadWeek } from '../progress/weekly';
import { goalProgress } from '../progress/goal';
import { useSelfRating } from '../rating/self';
import { useCoach } from '../coach/useCoach';
import { useCoachSays } from '../coach/words';
import { Wait } from '../ui/Loading';

/** This week in three wins, one habit and your goal, as a card you can send on WhatsApp. */
export default function WeeklyReport() {
  const { t, i18n } = useTranslation();
  const self = useSelfRating();
  const profile = useProfile();
  const w = useLiveQuery(loadWeek, []);
  const coach = useCoach();
  const says = useCoachSays();
  const goal = useLiveQuery(async () => (await db.settings.get('main'))?.goal ?? null, []);
  if (!w) return <div className="stack"><TopBack to="/me" title={t('week.title')} /><Wait /></div>;

  const wins: string[] = [];
  if (w.accNow !== null && w.accBefore !== null && w.accNow > w.accBefore) wins.push(t('week.win.accuracy', { a: w.accBefore, b: w.accNow }));
  if (w.games > 0 && w.wins > 0) wins.push(t('week.win.games', { w: w.wins, n: w.games }));
  if (w.days >= 2) wins.push(t('week.win.days', { n: w.days }));
  if (w.lessons > 0) wins.push(t('week.win.lessons', { count: w.lessons }));
  if (w.puzzles > 0) wins.push(t('week.win.puzzles', { count: w.puzzles }));
  const shown = wins.slice(0, 3);
  const habit = habitOf(w);
  const gp = goal ? goalProgress(goal, self.rating, new Date()) : null;
  const date = (iso: string) => showDate(iso, i18n.language);
  const text = t('week.shareText', { days: w.days, lessons: w.lessons, puzzles: w.puzzles });
  return (
    <div className="pg">
      <TopBack to="/me" title={t('week.title')} />
      <h2 className="display">{!shown.length ? t('week.quietHead') : profile.name ? t('week.goodName', { name: profile.name }) : t('week.good')}</h2>
      <div className="two-up">
      {shown.length ? (
          <div className="panel">{shown.map((x) => <div key={x} className="panel-row"><span className="plan-no done" aria-hidden="true">✓</span><span className="grow">{x}</span></div>)}</div>
      ) : <p className="muted">{t('week.quiet')}</p>}
      <div className="stack">
      <div className="hint small"><span className="hint-tag">{t('week.habit')}</span>{coach?.diagnosis.found.length ? says(coach) : t(`week.habit.${habit}`)}</div>
      <div className="card" style={{ display: 'grid', gap: 6 }}>
        {goal && gp ? (
          <>
            <span className="muted small">{t('week.goalHead')}: {t('week.goal', { n: goal.target, date: date(goal.by) })}</span>
            <div className="bar"><i style={{ width: `${gp.pct}%` }} /></div>
            <span className="small">{t('week.progress', { pct: gp.pct })} {gp.onTrack ? t('week.onTrack') : t('week.behind')}</span>
          </>
        ) : <span className="row-between"><span className="muted small">{t('plan.goal.none')}</span><a className="btn secondary compact" style={{ width: "auto" }} href="#weekly-plan">{t("week.setGoal")}</a></span>}
      </div>
      </div>
      </div>
      <WeeklyPlan embedded />
      <div className="pg-foot duo">
        <a className="btn btn-ico" href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer"><Ico name="share" /><span>{t('week.share')}</span></a>
        {'share' in navigator && <button type="button" className="btn secondary btn-ico" onClick={() => void navigator.share({ text }).catch(() => undefined)}><Ico name="send" /><span>{t('week.coach')}</span></button>}
      </div>
    </div>
  );
}
