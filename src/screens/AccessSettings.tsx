import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { TopBack } from '../ui/TopBack';
import { Segmented } from '../ui/Segmented';
import { Sheru } from '../ui/Sheru';
import { usePrefs, type Prefs } from '../prefs/prefs';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../progress/db';
import { updateSettings } from '../progress/settings';
import { exportMyData } from '../progress/exportData';
import { savePuzzlesOffline } from '../puzzles/offline';

function Toggle({ label, sub, on, onChange }: { label: string; sub?: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="panel-row">
      <span className="grow">
        {label}
        {sub && <span className="muted small block">{sub}</span>}
      </span>
      <button type="button" className="switch" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}><i /></button>
    </div>
  );
}

/** Text size, motion, contrast, data saver, typed moves, the evaluation bar, and taking your data out. */
export default function AccessSettings() {
  const { t } = useTranslation();
  const p = usePrefs();
  const [busy, setBusy] = useState(false);
  const [offline, setOffline] = useState<{ state: 'idle' | 'saving' | 'done' | 'fail'; done: number; total: number }>({ state: 'idle', done: 0, total: 0 });
  const set = (patch: Partial<Prefs>) => void updateSettings(patch);
  const counts = useLiveQuery(() => db.settings.get('main'), [])?.analyticsOptIn ?? false;
  // Bytes the page has pulled over the network this visit (cached files count as zero).
  const kb = useMemo(() => Math.round(performance.getEntriesByType('resource').reduce((n, r) => n + ((r as PerformanceResourceTiming).transferSize || 0), 0) / 1024), []);

  return (
    <section className="stack">
      <TopBack to="/me" title={t('acc.title')} />
      <div className="intro-say">
        <Sheru pose="happy" size={64} />
        <p>{t('acc.intro')}</p>
      </div>

      <h2>{t('acc.text')}</h2>
      <div className="panel">
        <div className="panel-row">
          <Segmented label={t('acc.text')} value={p.textSize} onChange={(v) => set({ textSize: v })} options={[
            { value: 'normal', label: t('acc.text.normal') }, { value: 'large', label: t('acc.text.large') }, { value: 'xlarge', label: t('acc.text.xlarge') },
          ]} />
        </div>
        <Toggle label={t('acc.calm')} sub={t('acc.calm.sub')} on={p.calm} onChange={(v) => set({ calm: v })} />
        <Toggle label={t('acc.contrast')} sub={t('acc.contrast.sub')} on={p.contrast} onChange={(v) => set(v ? { contrast: true, boardTheme: 'contrast' } : { contrast: false, boardTheme: 'hawa' })} />
      </div>

      <h2>{t('acc.play')}</h2>
      <div className="panel">
        <Toggle label={t('acc.type')} sub={t('acc.type.sub')} on={p.typeMoves} onChange={(v) => set({ typeMoves: v })} />
        <Toggle label={t('nudge.label')} sub={t('nudge.sub')} on={p.nudge} onChange={(v) => set({ nudge: v })} />
        <Toggle label={t('acc.human')} sub={t('acc.human.sub')} on={p.humanBots} onChange={(v) => set({ humanBots: v })} />
        <Toggle label={t('acc.counts')} sub={t('acc.counts.sub')} on={counts} onChange={(v) => void updateSettings({ analyticsOptIn: v })} />
        <Toggle label={t('acc.eval')} sub={t('acc.eval.sub')} on={p.showEval} onChange={(v) => set({ showEval: v })} />
      </div>

      <h2>{t('acc.dataH')}</h2>
      <div className="panel">
        <Toggle label={t('acc.saver')} sub={t('acc.saver.sub')} on={p.dataSaver} onChange={(v) => set({ dataSaver: v })} />
        <div className="panel-row"><span className="grow muted small">{t('acc.used', { kb })}</span></div>
        <div className="panel-row stacked">
          <span className="muted small">{offline.state === 'saving' ? t('acc.offline.progress', offline) : offline.state === 'done' ? t('acc.offline.done') : offline.state === 'fail' ? t('acc.offline.fail') : t('acc.offline.sub')}</span>
          <button type="button" className="btn secondary" disabled={offline.state === 'saving'} onClick={() => { setOffline({ state: 'saving', done: 0, total: 0 }); savePuzzlesOffline((done, total) => setOffline({ state: 'saving', done, total })).then(() => setOffline((o) => ({ ...o, state: 'done' })), () => setOffline((o) => ({ ...o, state: 'fail' }))); }}>{t('acc.offline')}</button>
        </div>
      </div>

      <h2>{t('acc.mine')}</h2>
      <div className="panel">
        <div className="panel-row stacked">
          <span className="muted small">{t('acc.download.sub')}</span>
          <button type="button" className="btn secondary" disabled={busy} onClick={() => { setBusy(true); void exportMyData().finally(() => setBusy(false)); }}>{t('acc.download')}</button>
        </div>
      </div>
    </section>
  );
}
