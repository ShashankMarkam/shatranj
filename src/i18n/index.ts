import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import en from './en.json';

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
    // Hindi is the bigger file; it is fetched only for a player who uses it (see loadLanguage)
    resources: { en: { translation: strings(en) } },
    partialBundledLanguages: true,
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

/** Fetch a language's strings if they are not in memory yet. Call it before switching to Hindi. */
export async function loadLanguage(lng: string): Promise<void> {
  if (lng.startsWith('hi') && !i18n.hasResourceBundle('hi', 'translation')) {
    i18n.addResourceBundle('hi', 'translation', strings((await import('./hi.json')).default));
  }
}

/** Resolves once the detected language is ready, so the first screen never flashes in the wrong language. */
export const i18nReady: Promise<void> = loadLanguage(i18n.language ?? 'en').then(() => void i18n.changeLanguage(i18n.language));

i18n.on('languageChanged', (lng) => {
  document.documentElement.lang = lng;
});

export function currentLanguage(): Language {
  return i18n.resolvedLanguage === 'hi' ? 'hi' : 'en';
}

export default i18n;
