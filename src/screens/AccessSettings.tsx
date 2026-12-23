
import { useTranslation } from 'react-i18next';
import { TopBack } from '../ui/TopBack';
import { Toggle } from '../ui/Toggle';
import { usePrefs, type Prefs } from '../prefs/prefs';
import { updateSettings } from '../progress/settings';

/** Playing options: typed moves, the blunder nudge, human-like bots and the evaluation bar. */
export default function AccessSettings() {
  const { t } = useTranslation();
  const p = usePrefs();
  const set = (patch: Partial<Prefs>) => void updateSettings(patch);

  return (
    <section className="stack">
      <TopBack to="/me?tab=settings" title={t('acc.title')} />
      <div className="panel">
        <Toggle label={t('acc.type')} sub={t('acc.type.sub')} on={p.typeMoves} onChange={(v) => set({ typeMoves: v })} />
        <Toggle label={t('nudge.label')} sub={t('nudge.sub')} on={p.nudge} onChange={(v) => set({ nudge: v })} />
        <Toggle label={t('acc.human')} sub={t('acc.human.sub')} on={p.humanBots} onChange={(v) => set({ humanBots: v })} />
        <Toggle label={t('acc.eval')} sub={t('acc.eval.sub')} on={p.showEval} onChange={(v) => set({ showEval: v })} />
      </div>
    </section>
  );
}
