import { db, type SettingsRow } from './db';

/** Merge changes into the single settings row, creating it with defaults if needed. */
export async function updateSettings(patch: Partial<Omit<SettingsRow, 'key'>>): Promise<void> {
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
  });
}
