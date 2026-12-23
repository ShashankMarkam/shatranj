import { useTranslation } from 'react-i18next';
import { SUPPORTED_LANGUAGES, currentLanguage } from '../i18n';
import { setLanguage } from './language';

export function LanguagePicker() {
  const { t } = useTranslation();
  const active = currentLanguage();
  return (
    <div className="segmented" role="group" aria-label={t('screen.profile.language')}>
      {SUPPORTED_LANGUAGES.map((lang) => (
        <button
          key={lang}
          type="button"
          className="seg"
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
