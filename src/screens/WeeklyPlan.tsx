import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLiveQuery } from 'dexie-react-hooks';
import { TopBack } from '../ui/TopBack';
import { Segmented } from '../ui/Segmented';
import { db } from '../progress/db';
import { updateSettings } from '../progress/settings';
import { today } from '../progress/clock';
import { addMonths, goalProgress } from '../progress/goal';
import { useSelfRating } from '../rating/self';

const HOURS = [2, 4, 6, 8] as const;
const SPLIT = [['lessons', 20], ['tactics', 30], ['endings', 15], ['openings', 10], ['slow', 15], ['review', 10]] as const;

/** Weekly plan: how many hours you have, and one rating goal with a date. The plan follows what you really do. */
export default function WeeklyPlan() {
  const { t, i18n } = useTranslation();
  const self = useSelfRating();
  const s = useLiveQuery(async () => (await db.settings.get('main')) ?? null, []);
  const hours = s?.weeklyHours ?? 4;
  const goal = s?.goal ?? null;
  const [draft, setDraft] = useState<number | null>(null);
  const [months, setMonths] = useState<3 | 6 | 12>(6);
  const [saved, setSaved] = useState(false);
  const target = draft ?? goal?.target ?? Math.round((self.rating + 100) / 50) * 50;
  const fmt = (iso: string) => new Intl.DateTimeFormat(i18n.language, { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(`${iso}T00:00:00`));
  const gp = goal ? goalProgress(goal, self.rating, new Date()) : null;
  return (
    <div className="stack">
      <TopBack to="/me" title={t('plan.title')} />
      <div className="card stack">
        <h2>{t('plan.hours')}</h2>
        <Segmented label={t('plan.hours')} value={hours} onChange={(h) => void updateSettings({ weeklyHours: h })} options={HOURS.map((h) => ({ value: h, label: h === 8 ? '8+' : String(h) }))} />
        <p className="muted small">{t('plan.hoursNote', { n: Math.round((hours * 60) / 7) })}</p>
      </div>
      <div className="card stack">
        <h2>{t('plan.goal')}</h2>
        {goal && gp && <p><strong>{t('plan.goal.set', { n: goal.target, date: fmt(goal.by) })}</strong><br /><span className="muted small">{t('week.progress', { pct: gp.pct })} {gp.onTrack ? t('week.onTrack') : t('week.behind')}</span></p>}
        {!goal && <p className="muted">{t('plan.goal.none')}</p>}
        <div className="row-between">
          <span className="eyebrow">{t('plan.target')}</span>
          <span className="row-between" style={{ gap: 12 }}>
            <button type="button" className="btn secondary compact" aria-label={t('plan.lower')} onClick={() => { setDraft(Math.max(100, target - 50)); setSaved(false); }}>−</button>
            <strong className="big-score" style={{ fontSize: '1.5rem' }}>{target}</strong>
            <button type="button" className="btn secondary compact" aria-label={t('plan.higher')} onClick={() => { setDraft(Math.min(3000, target + 50)); setSaved(false); }}>+</button>
          </span>
        </div>
        <Segmented label={t('plan.by')} value={months} onChange={(m) => { setMonths(m); setSaved(false); }} options={[{ value: 3, label: t('plan.by.3') }, { value: 6, label: t('plan.by.6') }, { value: 12, label: t('plan.by.12') }]} />
        <button type="button" className="btn" onClick={() => { void updateSettings({ goal: { target, by: addMonths(today(), months), from: self.rating, setOn: today() } }).then(() => { setDraft(null); setSaved(true); }); }}>{t('plan.save')}</button>
        {saved && <p role="status" className="muted small">{t('plan.saved')}</p>}
      </div>
      <div className="card stack">
        <h2>{t('plan.spent')}</h2>
        <p className="muted small">{t('plan.spent.note')}</p>
        <ul className="stack tight">{SPLIT.map(([k, n]) => <li key={k} className="row-between"><span>{t(`plan.split.${k}`)}</span><strong>{n}%</strong></li>)}</ul>
      </div>
    </div>
  );
}
