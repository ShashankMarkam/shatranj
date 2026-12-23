/**
 * Local calendar date as YYYY-MM-DD in the device's own time zone (brief section 17).
 * Never use UTC for streaks: India is UTC+5:30.
 */
export function localDate(at: Date = new Date(), timeZone?: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(at);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

/** A date the way people write it ("23 Dec 2026"). Never 12/23/2026, which reads differently from country to country. */
export function showDate(at: string, lang: string, o: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }): string {
  // a bare calendar date is read at noon, so no time zone can move it to the day before
  return new Date(at.length === 10 ? `${at}T12:00:00` : at).toLocaleDateString(lang.startsWith('hi') ? 'hi-IN' : 'en-GB', o);
}
