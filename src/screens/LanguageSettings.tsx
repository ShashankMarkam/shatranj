import { useTranslation } from 'react-i18next';
import { TopBack } from '../ui/TopBack';
import { Toggle } from '../ui/Toggle';
import { LanguagePicker } from '../app/LanguagePicker';
import { usePrefs, type Prefs } from '../prefs/prefs';
import { updateSettings } from '../progress/settings';

/** Language and words (canvas W11): the app language and how you play moves. */
export default function LanguageSettings() {
  const { t } = useTranslation();
  const p = usePrefs();
  const set = (patch: Partial<Prefs>) => void updateSettings(patch);
  return (
    <section className="stack">
      <TopBack to="/me" title={t('ls.title')} />
      <h2>{t('screen.profile.language')}</h2>
      <div className="panel">
        <div className="panel-row stacked"><LanguagePicker /></div>
      </div>
      <h2>{t('ls.moves')}</h2>
      <div className="panel">
        <Toggle label={t('acc.type')} sub={t('acc.type.sub')} on={p.typeMoves} onChange={(v) => set({ typeMoves: v })} />
      </div>
      <p className="muted small">{t('ls.foot')}</p>
    </section>
  );
}
