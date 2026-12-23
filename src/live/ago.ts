import type { TFunction } from 'i18next';

/** "Online now", "5 minutes ago", "Not seen yet". `now` is when the list was read. */
export function ago(ms: number, now: number, t: TFunction, language: string): string {
  if (ms === 0) return t('friends.longAgo');
  const m = Math.max(0, Math.round((now - ms) / 60_000));
  if (m < 10) return t('friends.online');
  const rtf = new Intl.RelativeTimeFormat(language, { numeric: 'auto' });
  return m < 60 ? rtf.format(-m, 'minute') : m < 1440 ? rtf.format(-Math.round(m / 60), 'hour') : rtf.format(-Math.round(m / 1440), 'day');
}
