/** A phone with 2 GB of memory or less (where the browser says so). Heavy features switch themselves down there. */
export function isLowEnd(): boolean {
  const n = typeof navigator === 'undefined' ? undefined : (navigator as Navigator & { deviceMemory?: number });
  return typeof n?.deviceMemory === 'number' && n.deviceMemory <= 2;
}

/** The engine reads this at search time; PrefsEffects keeps it in step with the data-saver setting. */
export const SAVER_KEY = 'shala-saver';
export function saverOn(): boolean {
  try { return localStorage.getItem(SAVER_KEY) === '1'; } catch { return false; }
}
