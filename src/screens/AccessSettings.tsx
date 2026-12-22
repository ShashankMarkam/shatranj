
import { useTranslation } from 'react-i18next';
import { TopBack } from '../ui/TopBack';
import { Toggle } from '../ui/Toggle';
import { Sheru } from '../ui/Sheru';
import { usePrefs, type Prefs } from '../prefs/prefs';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../progress/db';
import { updateSettings } from '../progress/settings';

/** Playing options: typed moves, the blunder nudge, human-like bots, usage counts and the evaluation bar. */
export default function AccessSettings() {
  const { t } = useTranslation();
  const p = usePrefs();
  const set = (patch: Partial<Prefs>) => void updateSettings(patch);
  const counts = useLiveQuery(() => db.settings.get('main'), [])?.analyticsOptIn ?? false;

  return (
    <section className="stack">
      <TopBack to="/me?tab=settings" title={t('acc.title')} />
      <div className="intro-say">
        <Sheru pose="happy" size={64} />
        <p>{t('acc.intro')}</p>
      </div>

      <h2>{t('acc.play')}</h2>
      <div className="panel">
        <Toggle label={t('acc.type')} sub={t('acc.type.sub')} on={p.typeMoves} onChange={(v) => set({ typeMoves: v })} />
        <Toggle label={t('nudge.label')} sub={t('nudge.sub')} on={p.nudge} onChange={(v) => set({ nudge: v })} />
        <Toggle label={t('acc.human')} sub={t('acc.human.sub')} on={p.humanBots} onChange={(v) => set({ humanBots: v })} />
        <Toggle label={t('acc.counts')} sub={t('acc.counts.sub')} on={counts} onChange={(v) => void updateSettings({ analyticsOptIn: v })} />
        <Toggle label={t('acc.eval')} sub={t('acc.eval.sub')} on={p.showEval} onChange={(v) => set({ showEval: v })} />
      </div>

    </section>
  );
}
