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
      <Segmented label={t('acc.text')} value={p.textSize} onChange={(v) => set({ textSize: v })} options={(['normal', 'large', 'xlarge'] as const).map((v) => ({ value: v, name: `${t('acc.text')}: ${t(`acc.text.${v}`)}`, label: <span className={`aa ${v}`}>Aa</span> }))} />
      <Segmented<ThemeChoice> label={t('theme.title')} value={theme} onChange={setThemeChoice} options={[{ value: 'system', label: t('theme.system') }, { value: 'light', label: t('theme.light') }, { value: 'dark', label: t('theme.dark') }]} />
      <div className="panel">
        <Toggle label={t('acc.contrast')} on={p.contrast} onChange={(v) => set(v ? { contrast: true, boardTheme: 'contrast' } : { contrast: false, boardTheme: 'hawa' })} />
        <Toggle label={t('ds.safe')} on={p.safeColours} onChange={(v) => set({ safeColours: v })} />
        <Toggle label={t('ds.font')} on={p.readFont} onChange={(v) => set({ readFont: v })} />
        <Toggle label={t('acc.calm')} on={p.calm} onChange={(v) => set({ calm: v })} />
      </div>
      <div className="panel">
        <Toggle label={t('ds.homePlay')} on={p.homePlay} onChange={(v) => set({ homePlay: v })} />
        <Toggle label={t('ds.homeRecent')} on={p.homeRecent} onChange={(v) => set({ homeRecent: v })} />
      </div>
      <div className="panel">
        <Toggle label={t('ds.notifyFriends')} on={p.notifyFriends} onChange={(v) => set({ notifyFriends: v })} />
        <Toggle label={t('ds.notifyReviews')} on={p.notifyReviews} onChange={(v) => set({ notifyReviews: v })} />
      </div>
    </section>
  );
}
