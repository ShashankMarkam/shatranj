/** Which account this device's saved progress belongs to. Each account gets its own local database, so signing in
 *  as someone else never mixes two people's progress, and nobody's is deleted. */
export const FIRST_DB = 'shatranj-shala';
const KEY = 'shatranj-owners';
/** Saved outside the database but still one person's own. */
const PERSONAL = ['shatranj-import-names', 'shatranj-import-mine', 'shatranj-mode-best', 'shatranj-mirror', 'shatranj-endgames-done'];

/** `guest` is the database in use while signed out, once an account has taken the first one. */
interface Owners { current?: string; guest?: string; dbs: Record<string, string> }

function read(): Owners {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as Owners;
  } catch { /* storage blocked */ }
  return { dbs: {} };
}

function write(o: Owners): boolean {
  try { localStorage.setItem(KEY, JSON.stringify(o)); return true; } catch { return false; } // storage blocked
}

/** Put one person's own keys away under their id and bring out the other's. */
function swap(from: string, to: string): void {
  for (const key of PERSONAL) {
    const mine = localStorage.getItem(key);
    if (mine !== null) localStorage.setItem(`${key}@${from}`, mine);
    const theirs = localStorage.getItem(`${key}@${to}`);
    if (theirs === null) localStorage.removeItem(key);
    else localStorage.setItem(key, theirs);
  }
}

/** The database to open: the current owner's, else the signed-out one. */
export function deviceDb(): string {
  const o = read();
  return (o.current && o.dbs[o.current]) || o.guest || FIRST_DB;
}

/** Every database any account has used here. */
export const allDbs = (): string[] => {
  const o = read();
  return [...new Set([FIRST_DB, ...Object.values(o.dbs), ...(o.guest ? [o.guest] : [])])];
};

/** Make `id` the owner of what is on screen. `same`: the open database is theirs. `reload`: theirs must be opened first.
 *  `failed`: it could not be recorded, so nothing of theirs may be merged with what is open. */
export function claim(id: string, open: string): 'same' | 'reload' | 'failed' {
  const o = read();
  const from = o.current ?? (o.guest ? 'guest' : undefined);
  o.current = id;
  // a new account keeps what was done as a guest
  let took = false;
  if (!o.dbs[id]) {
    took = o.guest !== undefined;
    o.dbs[id] = o.guest ?? (Object.keys(o.dbs).length ? `${FIRST_DB}-${id}` : FIRST_DB);
    if (took) delete o.guest;
  }
  try {
    if (from && from !== id && !took) swap(from, id);
  } catch {
    return 'failed'; // nothing could be remembered, so reloading would not help
  }
  if (!write(o)) return 'failed';
  return o.dbs[id] === open ? 'same' : 'reload';
}

/** The databases that belong to an account. */
export const accountDbs = (): string[] => Object.values(read().dbs);

/** Signing out: put the account's data away (kept for the next sign-in) and give the device a guest's own database.
 *  Returns that database's name, or null when no account's data was on screen. */
export function park(): string | null {
  const o = read();
  if (!o.current) return null;
  const before = o.current;
  delete o.current;
  if (!o.guest) { // a guest database no account has taken over
    let n = 1;
    while (Object.values(o.dbs).includes(`${FIRST_DB}-guest${n}`)) n++;
    o.guest = `${FIRST_DB}-guest${n}`;
  }
  try { swap(before, 'guest'); } catch { return null; }
  return write(o) ? o.guest : null;
}

/** The account was deleted by its owner: what is on this device stays, as a guest's. */
export function release(): void {
  const o = read();
  if (!o.current) return;
  o.guest = o.dbs[o.current];
  delete o.dbs[o.current];
  delete o.current;
  write(o);
}
