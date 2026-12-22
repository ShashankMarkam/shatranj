import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { TopBack } from '../ui/TopBack';
import { Toggle } from '../ui/Toggle';
import { usePrefs, type Prefs } from '../prefs/prefs';
import { updateSettings } from '../progress/settings';
import { exportMyData } from '../progress/exportData';
import { savePuzzlesOffline } from '../puzzles/offline';

/** Data and offline (canvas W11): data saver, what this visit used, offline packs and your data. */
export default function DataSettings() {
  const { t } = useTranslation();
  const p = usePrefs();
  const [busy, setBusy] = useState(false);
  const [offline, setOffline] = useState<{ state: 'idle' | 'saving' | 'done' | 'fail'; done: number; total: number }>({ state: 'idle', done: 0, total: 0 });
  const set = (patch: Partial<Prefs>) => void updateSettings(patch);
  // Bytes the page has pulled over the network this visit (cached files count as zero).
  const kb = useMemo(() => Math.round(performance.getEntriesByType('resource').reduce((n, r) => n + ((r as PerformanceResourceTiming).transferSize || 0), 0) / 1024), []);
  return (
    <section className="stack">
      <TopBack to="/me?tab=settings" title={t('dt.title')} />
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
