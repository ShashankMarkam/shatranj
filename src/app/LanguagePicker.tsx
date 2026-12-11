import { useTranslation } from 'react-i18next';
import { SUPPORTED_LANGUAGES, currentLanguage } from '../i18n';
import { setLanguage } from './language';

export function LanguagePicker() {
  const { t } = useTranslation();
  const active = currentLanguage();
  return (
    <div className="stack" role="group" aria-label={t('screen.profile.language')}>
      {SUPPORTED_LANGUAGES.map((lang) => (
        <button
          key={lang}
          type="button"
          className={`btn secondary${active === lang ? ' selected' : ''}`}
          aria-pressed={active === lang}
          lang={lang}
          onClick={() => void setLanguage(lang)}
        >
          {t(`lang.${lang}`)}
        </button>
      ))}
    </div>
  );
}
