/** Which account this device's saved progress belongs to. Each account gets its own local database, so signing in
 *  as someone else never mixes two people's progress, and nobody's is deleted. */
export const FIRST_DB = 'shatranj-shala';
const KEY = 'shatranj-owners';
/** Saved outside the database but still one person's own. */
const PERSONAL = ['shatranj-import-names', 'shatranj-import-mine', 'shatranj-mode-best', 'shatranj-mirror', 'shatranj-endgames-done'];

interface Owners { current?: string; dbs: Record<string, string> }

function read(): Owners {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as Owners;
  } catch { /* storage blocked */ }
  return { dbs: {} };
}

/** The database to open: the current owner's, or the first one before anyone has signed in. */
export function deviceDb(): string {
  const o = read();
  return (o.current && o.dbs[o.current]) || FIRST_DB;
}

/** Every database any account has used here. */
export const allDbs = (): string[] => [...new Set([FIRST_DB, ...Object.values(read().dbs)])];

/** Make `id` the owner of what is on screen. True when the app has to reload to open that account's own database. */
export function claim(id: string, open: string): boolean {
  const o = read();
  const before = o.current;
  o.current = id;
  // the first person to sign in keeps what was done as a guest
  o.dbs[id] ??= before ? `${FIRST_DB}-${id}` : FIRST_DB;
  try {
    if (before && before !== id) {
      for (const key of PERSONAL) {
        const mine = localStorage.getItem(key);
        if (mine !== null) localStorage.setItem(`${key}@${before}`, mine);
        const theirs = localStorage.getItem(`${key}@${id}`);
        if (theirs === null) localStorage.removeItem(key);
        else localStorage.setItem(key, theirs);
      }
    }
    localStorage.setItem(KEY, JSON.stringify(o));
  } catch {
    return false; // nothing could be remembered, so reloading would not help
  }
  return o.dbs[id] !== open;
}
