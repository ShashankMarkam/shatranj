import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import en from './en.json';
import hi from './hi.json';

export const SUPPORTED_LANGUAGES = ['en', 'hi'] as const;
export type Language = (typeof SUPPORTED_LANGUAGES)[number];

/** Drop the `_review` bookkeeping list; the UI never shows it. */
function strings(file: Record<string, unknown>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(file)) if (typeof v === 'string') out[k] = v;
  return out;
}

void i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: strings(en) },
      hi: { translation: strings(hi) },
    },
    supportedLngs: [...SUPPORTED_LANGUAGES],
    nonExplicitSupportedLngs: true,
    fallbackLng: 'en',
    // Keys are flat strings like "lesson.L1-U05-01.title", so no nesting separators.
    keySeparator: false,
    nsSeparator: false,
    interpolation: { escapeValue: false },
    detection: {
      // saved setting first, then the browser language, then fallback "en"
      order: ['localStorage', 'navigator'],
      lookupLocalStorage: 'shatranj-shala.lang',
      caches: ['localStorage'],
    },
  });

i18n.on('languageChanged', (lng) => {
  document.documentElement.lang = lng;
});

export function currentLanguage(): Language {
  return i18n.resolvedLanguage === 'hi' ? 'hi' : 'en';
}

export default i18n;
