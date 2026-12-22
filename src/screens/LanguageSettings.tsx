import { useTranslation } from 'react-i18next';
import { TopBack } from '../ui/TopBack';
import { Toggle } from '../ui/Toggle';
import { LanguagePicker } from '../app/LanguagePicker';
import { sanWords } from '../chess/speak';
import { usePrefs, type Prefs } from '../prefs/prefs';
import { updateSettings } from '../progress/settings';

/** Language and words (canvas W11): the app language and how you play moves. */
export default function LanguageSettings() {
  const { t } = useTranslation();
  const p = usePrefs();
  const set = (patch: Partial<Prefs>) => void updateSettings(patch);
  return (
    <section className="stack">
      <TopBack to="/me?tab=settings" title={t('ls.title')} />
      <h2>{t('screen.profile.language')}</h2>
      <div className="panel">
        <div className="panel-row stacked"><LanguagePicker /></div>
      </div>
      <h2>{t('ls.written')}</h2>
      <div className="panel" role="radiogroup" aria-label={t('ls.written')}>
        {(['letters', 'words'] as const).map((k) => (
          <label key={k} className="panel-row"><input type="radio" name="notation" checked={p.moveNames === k} onChange={() => set({ moveNames: k })} /><span className="grow"><strong>{['Nf3', 'Bxe5', 'O-O'].map((m) => (k === 'words' ? sanWords(m, t) : m)).join(' · ')}</strong><span className="muted small">{t(`ls.${k}`)}</span></span></label>
        ))}
      </div>
      <h2>{t('ls.moves')}</h2>
      <div className="panel">
        <Toggle label={t('ls.speak')} sub={t('ls.speak.sub')} on={p.speakMoves} onChange={(v) => set({ speakMoves: v })} />
        <Toggle label={t('acc.type')} sub={t('acc.type.sub')} on={p.typeMoves} onChange={(v) => set({ typeMoves: v })} />
      </div>
      <p className="muted small">{t('ls.foot')}</p>
    </section>
  );
}
