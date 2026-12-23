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

const HOURS = [2, 4, 6, 8] as const;
const SPLIT = [['lessons', 20], ['tactics', 30], ['endings', 15], ['openings', 10], ['slow', 15], ['review', 10]] as const;

const TINT = ['var(--brand)', 'var(--brand-2)', 'var(--sage)', 'var(--pink)', 'var(--sq-dark)', 'var(--text-2)'];

/** Weekly plan: how many hours you have, and one rating goal with a date. The plan follows what you really do. */
export default function WeeklyPlan() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const self = useSelfRating();
  const s = useSettings();
  const goal = s?.goal ?? null;
  const [hoursDraft, setHours] = useState<number | null>(null);
  const hours = hoursDraft ?? s?.weeklyHours ?? 4;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<number | null>(null);
  const [months, setMonths] = useState<3 | 6 | 12>(6);
  const target = draft ?? goal?.target ?? Math.round((self.rating + 100) / 50) * 50;
  const fmt = (iso: string) => showDate(iso, i18n.language);
  const gp = goal ? goalProgress(goal, self.rating, new Date()) : null;
  return (
    <div className="pg">
      <TopBack to="/me" title={t('plan.title')} />
      <div className="two-up">
      <div className="stack">
      <div className="field">
        <span className="field-label">{t('plan.hours')}</span>
        <Segmented label={t('plan.hours')} value={hours} onChange={setHours} options={HOURS.map((h) => ({ value: h, label: h === 8 ? '8+' : String(h) }))} />
      </div>
      <div className="field">
        <span className="field-label">{t('plan.goal')}</span>
        <div className="card row-between" style={{ padding: 12 }}>
          <span>
            <strong>{goal ? t('plan.goal.set', { n: goal.target, date: fmt(goal.by) }) : t('plan.goal.none')}</strong>
            {gp && <><br /><span className="muted tiny">{t('week.progress', { pct: gp.pct })} {gp.onTrack ? t('week.onTrack') : t('week.behind')}</span></>}
          </span>
          <button type="button" className="btn secondary compact btn-ico" style={{ width: 'auto', flex: 'none' }} onClick={() => setEditing(true)}><Ico name="edit" /><span>{goal ? t('plan.change') : t('week.setGoal')}</span></button>
        </div>
      </div>
      </div>
      <div className="stack">
      <div style={{ display: 'grid', gap: 8 }}>
        <span className="field-label">{t('plan.spent')}</span>
        <div className="wp-bar" aria-hidden="true">{SPLIT.map(([k, n], i) => <i key={k} style={{ width: `${n}%`, background: TINT[i] }} />)}</div>
        <div className="wp-key">{SPLIT.map(([k, n], i) => <span key={k}><i style={{ background: TINT[i] }} aria-hidden="true" />{t(`plan.split.${k}`)} <b className="num">{n}%</b></span>)}</div>
      </div>
      <div className="card" style={{ display: 'grid', gap: 4 }}>
        <span className="muted small">{t('plan.with', { count: hours })}</span>
        <strong style={{ fontSize: 18 }}>{t('plan.perDay', { n: Math.round((hours * 60) / 7) })}</strong>
        <span className="muted tiny">{t('plan.spent.note')}</span>
      </div>
      <Link className="small" to="/study-plan">{t('plan.days')} ›</Link>
      </div>
      </div>
      <div className="pg-foot">
        <button type="button" className="btn btn-ico" onClick={() => void updateSettings({ weeklyHours: hours }).then(() => navigate('/'))}><Ico name="save" /><span>{t('plan.save')}</span></button>
      </div>
      {editing && (
        <Sheet title={t('plan.goal')} onClose={() => setEditing(false)}>
          <div className="row-between">
            <span className="field-label">{t('plan.target')}</span>
            <span className="btn-row">
              <button type="button" className="btn secondary compact" aria-label={t('plan.lower')} onClick={() => setDraft(Math.max(100, target - 50))}>−</button>
              <strong className="num" style={{ fontSize: 24, minWidth: 64, textAlign: 'center' }}>{target}</strong>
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
