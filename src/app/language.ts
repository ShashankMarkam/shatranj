import i18n, { loadLanguage, type Language } from '../i18n';
import { db } from '../progress/db';
import { grantEventStamp } from '../stamps/award';
import { announceStamps } from '../stamps/events';

/** Change the UI language and remember it on this device. */
export async function setLanguage(lang: Language): Promise<void> {
  await loadLanguage(lang);
  await i18n.changeLanguage(lang);
  const existing = await db.settings.get('main');
  await db.settings.put({
    key: 'main',
    dailyGoal: 1,
    onboarded: false,
    startLevel: null,
    installTipShown: false,
    analyticsOptIn: false,
    ...existing,
    language: lang,
  });
  // no stamps before setup is finished: picking a language on the welcome screen is not an achievement
  if (lang === 'hi' && existing?.onboarded) announceStamps(await grantEventStamp('hindi'));
}
