import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { showDate } from '../progress/dates';
import { TopBack } from '../ui/TopBack';
import { Segmented } from '../ui/Segmented';
import { Sheet } from '../ui/Sheet';
import { Ico } from '../ui/Ico';
import { updateSettings, useSettings } from '../progress/settings';
import { today } from '../progress/clock';
import { addMonths, goalProgress } from '../progress/goal';
import { useSelfRating } from '../rating/self';

const MINUTES = [5, 10, 20, 30, 45, 70] as const;
/** Weekly plan: how many hours you have, and one rating goal with a date. The plan follows what you really do. */
export default function WeeklyPlan({ embedded = false }: { embedded?: boolean }) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const self = useSelfRating();
  const s = useSettings();
  const goal = s?.goal ?? null;
  const [hoursDraft, setHours] = useState<number | null>(null);
  const minutes = hoursDraft ?? s?.dailyMinutes ?? Math.round((s?.weeklyHours ?? 4)*60/7);
  const hours = Math.round(minutes*7/6)/10;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<number | null>(null);
  const [months, setMonths] = useState<3 | 6 | 12>(6);
  const target = draft ?? goal?.target ?? Math.round((self.rating + 100) / 50) * 50;
  const fmt = (iso: string) => showDate(iso, i18n.language);
  const gp = goal ? goalProgress(goal, self.rating, new Date()) : null;
  return (
    <div className={embedded ? "stack weekly-plan-inline" : "pg"}>
      {embedded ? <h2 id="weekly-plan">{t("plan.title")}</h2> : <TopBack to="/me" title={t('plan.title')} />}
      <div className="two-up">
      <div className="stack">
      <div className="field">
        <span className="field-label">{t('plan1.howLong')}</span>
        <Segmented label={t('plan1.howLong')} value={minutes} onChange={setHours} options={MINUTES.map(m=>({value:m,label:String(m)}))} />
      </div>
      <div className="field">
        <span className="field-label">{t('plan.goal')}</span>
        <div className="card row-between">
          <span>
            <strong>{goal ? t('plan.goal.set', { n: goal.target, date: fmt(goal.by) }) : t('plan.goal.none')}</strong>
            {gp && <><br /><span className="muted tiny">{t('week.progress', { pct: gp.pct })} {gp.onTrack ? t('week.onTrack') : t('week.behind')}</span></>}
          </span>
          <button type="button" className="btn secondary compact btn-ico" style={{ width: 'auto', flex: 'none' }} onClick={() => setEditing(true)}><Ico name="edit" /><span>{goal ? t('plan.change') : t('week.setGoal')}</span></button>
        </div>
      </div>
      </div>
      <div className="stack">
      <div className="card" style={{ display: 'grid', gap: 4 }}>
        <span className="muted small">{t('plan.with', { count: hours })}</span>
        <strong style={{ fontSize: 'var(--fs-m)' }}>{t('plan.perDay', { n: minutes })}</strong>
        <span className="muted tiny">{t('plan.fits')}</span>
      </div>
      <Link className="small" to="/learn">{t('h.training')} ›</Link>
      </div>
      </div>
      <div className="pg-foot">
        <button type="button" className="btn btn-ico" onClick={() => void updateSettings({ weeklyHours: hours, dailyMinutes: minutes }).then(() => { setHours(null); if (!embedded) navigate("/me/week"); })}><Ico name="save" /><span>{t('plan.save')}</span></button>
      </div>
      {editing && (
        <Sheet title={t('plan.goal')} onClose={() => setEditing(false)}>
          <div className="row-between">
            <span className="field-label">{t('plan.target')}</span>
            <span className="btn-row">
              <button type="button" className="btn secondary compact" aria-label={t('plan.lower')} onClick={() => setDraft(Math.max(100, target - 50))}>−</button>
              <strong className="num" style={{ fontSize: 'var(--fs-xl)', minWidth: 64, textAlign: 'center' }}>{target}</strong>
              <button type="button" className="btn secondary compact" aria-label={t('plan.higher')} onClick={() => setDraft(Math.min(3000, target + 50))}>+</button>
            </span>
          </div>
          <Segmented label={t('plan.by')} value={months} onChange={setMonths} options={[{ value: 3, label: t('plan.by.3') }, { value: 6, label: t('plan.by.6') }, { value: 12, label: t('plan.by.12') }]} />
          <button type="button" className="btn btn-ico" onClick={() => void updateSettings({ goal: { target, by: addMonths(today(), months), from: self.rating, setOn: today() } }).then(() => { setDraft(null); setEditing(false); })}><Ico name="save" /><span>{t('plan.goal.save')}</span></button>
        </Sheet>
      )}
    </div>
  );
}
