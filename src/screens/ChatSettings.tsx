import { useTranslation } from 'react-i18next';
import { TopBack } from '../ui/TopBack';
import { Toggle } from '../ui/Toggle';
import { usePrefs } from '../prefs/prefs';
import { updateSettings } from '../progress/settings';

/** Chat in online games: quick phrases only, or none. There is no free text. */
export default function ChatSettings() {
  const { t } = useTranslation();
  const p = usePrefs();
  return (
    <section className="stack">
      <TopBack to="/me/privacy" title={t('cs.title')} />
      <div className="panel">
        <Toggle label={t('cs.quick')} sub={[1, 2, 4, 3].map((k) => t(`chat.phrase${k}`)).join(' · ')} on={p.chat} onChange={(v) => void updateSettings({ chat: v })} />
        <Toggle label={t('cs.hide')} on={p.hideNames} onChange={(v) => void updateSettings({ hideNames: v })} />
      </div>
      <p className="muted small">{t('cs.why')}</p>
    </section>
  );
}
