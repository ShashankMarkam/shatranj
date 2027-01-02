import Dexie from 'dexie';
import { db } from './db';
import { accountDbs, allDbs } from './owner';

export const RESET_WORD = 'RESET';

/** The reset button unlocks only when the exact word has been typed (spaces around it are ignored; case matters). */
export function resetConfirmed(typed: string): boolean {
  return typed.trim() === RESET_WORD;
}

/** Local-storage keys that belong to the app (language, theme, intro, dev date). */
export function isAppKey(key: string): boolean {
  return key.startsWith('shatranj') || key.startsWith('shala');
}

/** Erase every saved thing: all tables, the language and theme choice, and the "intro seen" flag. */
export async function resetAll(): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) await table.clear();
  });
  // another account's progress on this device is not this person's to erase
  const theirs = accountDbs().filter((name) => name !== db.name);
  for (const name of allDbs()) if (name !== db.name && !theirs.includes(name)) await Dexie.delete(name);
  try {
    for (const key of Object.keys(localStorage)) if (isAppKey(key) && !(theirs.length && (key === 'shatranj-owners' || key.includes('@')))) localStorage.removeItem(key);
  } catch {
    /* storage blocked: nothing to clear */
  }
}
