import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { TopBack } from '../ui/TopBack';
import { Segmented } from '../ui/Segmented';
import { Toggle } from '../ui/Toggle';
import { usePrefs, type Prefs } from '../prefs/prefs';
import { updateSettings } from '../progress/settings';
import { setThemeChoice, useThemeChoice, type ThemeChoice } from '../app/theme';

/** Display (canvas W11): text size, theme, contrast and calm motion. */
export default function DisplaySettings() {
  const { t } = useTranslation();
  const p = usePrefs();
  const theme = useThemeChoice();
  const set = (patch: Partial<Prefs>) => void updateSettings(patch);
  return (
    <section className="stack">
      <TopBack to="/me?tab=settings" title={t('ds.title')} />
      <h2>{t('acc.text')}</h2>
      <div className="panel">
        <div className="panel-row">
          <Segmented label={t('acc.text')} value={p.textSize} onChange={(v) => set({ textSize: v })} options={[
            { value: 'normal', label: t('acc.text.normal') }, { value: 'large', label: t('acc.text.large') }, { value: 'xlarge', label: t('acc.text.xlarge') },
          ]} />
        </div>
      </div>
      <h2>{t('theme.title')}</h2>
      <div className="panel">
        <div className="panel-row">
          <Segmented<ThemeChoice> label={t('theme.title')} value={theme} onChange={setThemeChoice} options={[{ value: 'system', label: t('theme.system') }, { value: 'light', label: t('theme.light') }, { value: 'dark', label: t('theme.dark') }]} />
        </div>
      </div>
      <h2>{t('ds.look')}</h2>
      <div className="panel">
        <Toggle label={t('acc.contrast')} sub={t('acc.contrast.sub')} on={p.contrast} onChange={(v) => set(v ? { contrast: true, boardTheme: 'contrast' } : { contrast: false, boardTheme: 'hawa' })} />
        <Toggle label={t('ds.safe')} sub={t('ds.safe.sub')} on={p.safeColours} onChange={(v) => set({ safeColours: v })} />
        <Toggle label={t('ds.font')} sub={t('ds.font.sub')} on={p.readFont} onChange={(v) => set({ readFont: v })} />
        <Toggle label={t('acc.calm')} sub={t('acc.calm.sub')} on={p.calm} onChange={(v) => set({ calm: v })} />
      </div>
      <Link className="small" to="/me/board">{t('bset.title')} ›</Link>
    </section>
  );
}
