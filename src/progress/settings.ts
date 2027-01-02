import { useLiveQuery } from 'dexie-react-hooks';
import { db, type SettingsRow } from './db';

/** Merge changes into the single settings row, creating it with defaults if needed. */
export async function updateSettings(patch: Partial<Omit<SettingsRow, 'key'>>): Promise<void> {
  await db.transaction("rw",db.settings,async()=>{
  const existing = await db.settings.get('main');
  await db.settings.put({
    key: 'main',
    language: 'en',
    dailyGoal: 1,
    onboarded: false,
    startLevel: null,
    installTipShown: false,
    analyticsOptIn: false,
    ...existing,
    ...patch,
    ...(('dailyGoal' in patch || 'startLevel' in patch) && !('goalAt' in patch) && { goalAt: new Date().toISOString() }),
  });
  });
}

let last: SettingsRow | null | undefined;

/**
 * Your settings row, kept up to date: null when nothing is saved yet, undefined only until the first read.
 * The last value is remembered, so a page you switch to shows your name and rating at once instead of placeholders.
 */
export function useSettings(): SettingsRow | null | undefined {
  return useLiveQuery(async () => (last = (await db.settings.get('main')) ?? null), [], last);
}
