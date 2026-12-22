import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useLiveQuery } from 'dexie-react-hooks';
import { StepChip } from '../ui/StepChip';
import { Segmented } from '../ui/Segmented';
import { db } from '../progress/db';
import { updateSettings } from '../progress/settings';
import { ratingOfLevel } from '../rating/self';
import { stageOf } from '../progress/stages';
import { savePuzzlesOffline } from '../puzzles/offline';
import { rangeOf } from './PlacementResult';

const PIECE: Record<string, string> = { knight: '/art/rank-knight.svg', bishop: '/art/piece-wb.svg', rook: '/art/rank-rook.svg', queen: '/art/rank-queen.svg', king: '/art/rank-king.svg', master: '/art/rank-master.svg' };
/** Minutes a day, as the daily goal in lessons (1, 3 or 5). */
const MINUTES = [{ min: 5, goal: 1 }, { min: 10, goal: 3 }, { min: 20, goal: 5 }] as const;

/** Your first plan (canvas W06): where you are, how long each day, and saving practice for offline. */
export default function YourPlan() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const settings = useLiveQuery(() => db.settings.get('main'), []);
  const level = Math.max(1, Math.min(10, Number(params.get('l')) || settings?.startLevel || 1));
  const stage = stageOf(ratingOfLevel(level));
  const { lo, hi } = rangeOf(level);
  const goal = settings?.dailyGoal ?? 3;
  const [offline, setOffline] = useState<'idle' | 'saving' | 'done' | 'fail'>('idle');
  const span = stage.hi === Infinity ? 600 : stage.hi - stage.lo;
  const left = Math.max(0, Math.min(100, ((lo - stage.lo) / span) * 100));
  const width = Math.max(4, Math.min(100 - left, ((hi - lo) / span) * 100));
  const name = t(`stage.${stage.key}`);
  const save = () => { setOffline('saving'); savePuzzlesOffline(() => undefined).then(() => setOffline('done'), () => setOffline('fail')); };
  return (
    <div className="cv" style={{ padding: 0, gap: 0 }}>
      <header className="cv-top">
        <Link to={`/start/result?l=${level}`} className="icon-btn" aria-label={t('common.back')}>←</Link>
        <StepChip n={3} label={t('plan1.step')} />
      </header>
      <div className="cv" style={{ paddingTop: 8, gap: 16, minHeight: 'calc(100dvh - var(--bars, 0px) - 76px)' }}>
        <div className="yp-say">
          <img className="sheru-av" src="/art/sheru-avatar.png" alt="" width="84" height="84" />
          <p className="yp-bub" style={{ margin: 0 }}>{t('plan1.at')} <strong>{t('plan1.level', { n: level, name: t(`level.${level}.name`) })}</strong>{t('plan1.good')}</p>
        </div>
        <div className="yp-card">
          <div className="yp-head">
            <span className="yp-badge"><img src={PIECE[stage.key]} alt="" style={{ width: 30, height: 30, display: 'block' }} /></span>
            <strong style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 19 }}>{t('plan1.stage', { n: stage.id, name })}</strong>
          </div>
          <div className="yp-body">
            <span className="num" style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 30, lineHeight: 1.1 }}>{t('pres.range', { lo, hi })}</span>
            <span className="muted small">{t('plan1.guess')}</span>
            <span className="yp-range" role="img" aria-label={t('plan1.rangeAlt', { lo, hi, name, from: stage.lo, to: stage.hi === Infinity ? '' : stage.hi })}>
              <i style={{ left: `${left}%`, width: `${width}%` }} /><b style={{ left: `${left}%`, width: `${width}%` }} />
            </span>
            <span className="row-between muted tiny num"><span>{stage.lo}</span><span>{stage.hi === Infinity ? '+' : stage.hi}</span></span>
          </div>
        </div>
        <div className="field">
          <span className="field-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--text-2)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ display: 'block', flex: 'none' }}><line x1="10" x2="14" y1="2" y2="2" /><line x1="12" x2="15" y1="14" y2="11" /><circle cx="12" cy="14" r="8" /></svg>
            {t('plan1.howLong')}
          </span>
          <Segmented label={t('plan1.howLong')} value={goal} onChange={(g) => void updateSettings({ dailyGoal: g })} options={MINUTES.map((m) => ({ value: m.goal, label: t('plan1.min', { n: m.min }) }))} />
        </div>
        <div className="yp-off">
          <span className="yp-tile"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--text-2)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ display: 'block', flex: 'none' }}><path d="M12 13v8l-4-4" /><path d="m12 21 4-4" /><path d="M4.393 15.269A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.436 8.284" /></svg></span>
          <span className="grow" style={{ display: 'grid', gap: 2, flex: 1, minWidth: 0 }}>
            <strong style={{ fontWeight: 600, fontSize: 15 }}>{t('plan1.offline')}</strong>
            <span className="muted tiny">{offline === 'done' ? t('acc.offline.done') : offline === 'fail' ? t('plan1.offline.fail') : t('plan1.offline.sub')}</span>
          </span>
          <button type="button" role="switch" aria-checked={offline === 'done'} aria-label={t('plan1.offline')} className="switch" disabled={offline === 'saving' || offline === 'done'} onClick={save}><i /></button>
        </div>
        <div className="stack cv-foot" style={{ marginTop: 'auto', width: '100%' }}>
          <button type="button" className="btn btn-ico" onClick={() => navigate('/', { replace: true })}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 2v3" /><path d="M16 2v3" /><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M3 9h18" /><path d="m9 15 2 2 4-4" /></svg>
            <span>{t('plan1.first')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
