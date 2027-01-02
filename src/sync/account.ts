import Dexie from 'dexie';
import { useSyncExternalStore } from 'react';
import { GOOGLE_CLIENT_ID, GOOGLE_REDIRECT } from '../app/about';
import { EMPTY, merge, stable, type Snapshot } from './merge';
import { applySnapshot, readSnapshot } from './snapshot';
import { db, ShalaDB, type SettingsRow } from '../progress/db';
import { claim, deviceDb, park, release } from '../progress/owner';
import { saveProfile } from '../profile/profile';
import { clearOnline } from '../games/online';

export const accountsEnabled = GOOGLE_CLIENT_ID !== '';

export type SyncStatus = 'idle' | 'syncing' | 'ok' | 'error' | 'expired';
interface State { name: string | null; signedIn: boolean; status: SyncStatus; /** The last try at signing in was refused. */ failed?: boolean }

const KEY = 'shatranj-account';
let state: State = load();
const listeners = new Set<() => void>();

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { name: (JSON.parse(raw) as { name?: string }).name ?? null, signedIn: true, status: 'idle' };
  } catch { /* storage blocked: stay signed out */ }
  return { name: null, signedIn: false, status: 'idle' };
}
function set(next: Partial<State>): void {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
}
export const useAccount = (): State => useSyncExternalStore((l) => (listeners.add(l), () => listeners.delete(l)), () => state);

const api = async (path: string, method: string, body?: unknown, owner?: string, revision?: string): Promise<Response> =>
  fetch(path, { method, headers: body === undefined ? undefined : { 'Content-Type': 'application/json', ...(owner && { 'X-Owner': owner }), ...(revision !== undefined && { 'X-Sync-Revision': revision }) }, body: body === undefined ? undefined : JSON.stringify(body) });

/** This device's language, board and sound choices go along to another account's database; nothing personal does. */
async function openFor(name: string): Promise<void> {
  const here = await db.settings.get('main');
  if (!here) return;
  const keep: SettingsRow = { ...here, onboarded: false, startLevel: null, dailyGoal: 1 };
  for (const k of ['selfRating', 'selfSite', 'displayName', 'username', 'avatar', 'flair', 'profileAt', 'weeklyHours', 'goal', 'stagePassed'] as const) delete keep[k];
  const next = new ShalaDB(name);
  if (!(await next.settings.get('main'))) await next.settings.put(keep);
  next.close();
}

/** The cloud copy, made safe to merge: anything that is not a snapshot becomes empty. */
function normalise(x: unknown): Snapshot {
  const o = x as Partial<Snapshot> | null;
  if (!o || o.v !== 1) return EMPTY;
  // a row without its key would stop every later merge, so it is left out
  const arr = <T,>(v: T[] | undefined, ...keys: string[]): T[] => (Array.isArray(v) ? v.filter((r) => !!r && typeof r === 'object' && keys.every((k) => typeof (r as Record<string, unknown>)[k] === 'string')) : []);
  return { ...EMPTY, ...o, progress: arr(o.progress, 'lessonId'), units: arr(o.units, 'unitId'), daily: arr(o.daily, 'date'), badges: arr(o.badges, 'id'), puzzleLog: arr(o.puzzleLog, 'at', 'puzzleId'), openingRep: arr(o.openingRep, 'famId'), openingCards: arr(o.openingCards, 'id'), reviewCards: arr(o.reviewCards, 'id') };
}

/** The server takes up to 900,000 characters. A long puzzle history gives way first, oldest entries first,
 *  so that saving never stops for good. The full history stays on the device. */
const ROOM = 850_000;
export function fitToServer(s: Snapshot): Snapshot {
  let out = s;
  while (out.puzzleLog.length && new TextEncoder().encode(JSON.stringify(out)).length > ROOM) out = { ...out, puzzleLog: out.puzzleLog.slice(Math.ceil(out.puzzleLog.length / 10)) };
  return out;
}

/** Whether this device has seen its progress saved in the cloud since it signed in. */
const savedBefore = (): boolean => {
  try { return (JSON.parse(localStorage.getItem(KEY) ?? '{}') as { saved?: boolean }).saved === true; } catch { return false; }
};
const rememberSaved = (): void => {
  try { if (state.signedIn && !savedBefore()) localStorage.setItem(KEY, JSON.stringify({ name: state.name, saved: true })); } catch { /* storage blocked */ }
};

let running = false;
let deleting = false;
let current: Promise<void> = Promise.resolve();
/** Pull the cloud copy, merge it with this device, save the result on both sides. Merging only ever adds. */
export function syncNow(): Promise<void> {
  if (!state.signedIn || deleting) return Promise.resolve();
  if (running) { soon(); return current; } // what changed meanwhile is saved by the next round
  current = sync();
  return current;
}
async function sync(): Promise<void> {
  running = true;
  set({ status: 'syncing' });
  try {
    for (let tries=0; tries<4; tries++) {
    const res = await api('/api/sync', 'GET');
    if (res.status === 401) return set({ status: 'expired' });
    if (!res.ok) return set({ status: 'error' });
    const { data, owner, updatedAt } = (await res.json()) as { data: unknown; owner?: string; updatedAt?: number };
    // Someone else's account: open their own progress before anything is read from, or written to, this one.
    const whose = owner ? claim(owner, db.name) : 'same';
    if (whose === 'failed') return set({ status: 'error' });
    if (whose === 'reload') {
      await openFor(deviceDb()).catch(() => undefined);
      return window.location.reload();
    }
    // It was there and now it is gone: the account was deleted from another device. Uploading again would undo that.
    if (data === null && savedBefore()) {
      await signOut();
      return await showGuest();
    }
    const remote = normalise(data);
    const merged = merge(await readSnapshot(), remote);
    await applySnapshot(merged);
    const latest = merge(await readSnapshot(),merged);
    const changed = stable(latest) !== stable(remote);
    if (changed) {
      const put = await api('/api/sync', 'PUT', fitToServer(latest), owner, String(updatedAt ?? 0));
      if (put.status === 409) continue;
      if (put.status === 401) return set({ status: 'expired' });
      if (!put.ok) return set({ status: 'error' });
    }
    // only once the cloud really holds a copy: a new account with nothing to save must not look deleted next time
    if (data !== null || changed) rememberSaved();
    set({ status: 'ok' });
    // the name starts as Google's first name (kept on this device and in your synced profile), and is editable
    if (state.name && (await db.settings.get('main'))?.displayName === undefined) await saveProfile({ name: state.name });
    return;
    }
    set({status:'error'});
  } catch {
    set({ status: 'error' });
  } finally {
    running = false;
  }
}

interface Gis {
  accounts: { id: { initialize(o: object): void; renderButton(el: HTMLElement, o: object): void } };
}
let gisLoad: Promise<Gis> | null = null;
/** Google's sign-in script is fetched only when someone opens sign-in, so a normal visit never contacts Google. */
function loadGis(): Promise<Gis> {
  gisLoad ??= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    const late = setTimeout(() => fail(), 10_000); // some networks never answer
    const fail = () => { clearTimeout(late); gisLoad = null; reject(new Error('gis')); };
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onerror = fail;
    s.onload = () => {
      clearTimeout(late);
      const { google } = window as unknown as { google?: Gis };
      if (google) resolve(google);
      else fail(); // a blocker may answer with an empty script
    };
    document.head.append(s);
  });
  return gisLoad;
}

function nameFrom(credential: string): string | null {
  try {
    const bytes = Uint8Array.from(atob(credential.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
    const p = JSON.parse(new TextDecoder().decode(bytes)) as { given_name?: string; name?: string }; // names are not only A to Z
    return p.given_name ?? p.name ?? null;
  } catch {
    return null;
  }
}

async function onCredential(r: { credential?: string }): Promise<void> {
  if (!r.credential) return;
  const res = await api('/api/session', 'POST', { credential: r.credential }).catch(() => null);
  if (!res?.ok) return set({ failed: true });
  await signedInAs(nameFrom(r.credential));
}

async function signedInAs(name: string | null): Promise<void> {
  await clearOnline().catch(() => undefined); // it may be a different account this time; blocked storage must not stop sign-in
  try { localStorage.setItem(KEY, JSON.stringify({ name })); } catch { /* storage blocked: signed in for this visit only */ }
  set({ signedIn: true, name, status: 'idle', failed: false });
  await syncNow();
}

/** iPhones and iPads, where Google does not support its pop-up. An iPad calls itself a Mac with a touch screen. */
const leaves = (): boolean => GOOGLE_REDIRECT && (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

let started = false; // Google wants its set-up called once per page load, however many buttons are drawn
export async function showSignIn(el: HTMLElement): Promise<void> {
  const g = await loadGis();
  if (!started) g.accounts.id.initialize({ client_id: GOOGLE_CLIENT_ID, ...(leaves() ? { ux_mode: 'redirect', login_uri: `${window.location.origin}/api/google` } : { ux_mode: 'popup', callback: onCredential }) });
  started = true;
  g.accounts.id.renderButton(el, { theme: 'outline', size: 'large', shape: 'pill', text: 'signin_with', state: window.location.pathname, width: Math.min(260, Math.max(200, el.parentElement?.clientWidth || 260)) }); // its box's width: the spot itself is still empty
}

export async function signOut(): Promise<void> {
  await api('/api/session', 'DELETE').catch(() => null);
  try { localStorage.removeItem(KEY); } catch { /* nothing to clear */ }
  await clearOnline();
  set({ signedIn: false, name: null, status: 'idle' });
}

/** Signed out: nothing of the account stays on screen. Its data waits on this device for the next sign-in. */
async function showGuest(): Promise<void> {
  const name = park();
  if (!name) return;
  await openFor(name).catch(() => undefined); // language, board and sound choices come along
  window.location.replace('/');
}

/** The Sign out button: save what is not saved yet, sign out, then leave the account's data behind. */
export async function leave(): Promise<void> {
  await current;
  await syncNow();
  await signOut();
  await showGuest();
}

/** Erase everything held about you on the server (public profile, cloud copy); progress on this device stays. */
export async function deleteCloudCopy(): Promise<boolean> {
  deleting = true; // a save running at the same moment would put the copy straight back
  try {
    await current;
    const res = await api('/api/me', 'DELETE').catch(() => null);
    if (res?.ok) {
      await signOut(); // still signed in, the next sync would upload everything again
      release(); // the progress stays, but not under your name or picture
      await db.settings.update('main', { displayName: undefined, username: undefined, avatar: undefined, flair: undefined, profileAt: undefined });
    }
    return Boolean(res?.ok);
  } finally {
    deleting = false;
  }
}

let timer: ReturnType<typeof setTimeout> | undefined;
function soon(): void {
  clearTimeout(timer);
  timer = setTimeout(() => void syncNow(), 4000);
}
/** Before the device is erased: no new save starts, and the one under way finishes. The page reloads afterwards. */
export async function stopSync(): Promise<void> {
  deleting = true;
  clearTimeout(timer);
  await current;
}
/** Sync at start, a few seconds after any local change, and when the tab is hidden. */
export function startAutoSync(): void {
  if (!accountsEnabled) return;
  // back from Google on an iPhone: /api/google has signed them in, and left their name (or a refusal) for the app to read once
  const note = /(?:^|; )sh_back=([^;]*)/.exec(document.cookie)?.[1];
  if (note !== undefined) document.cookie = 'sh_back=; Path=/; Max-Age=0';
  if (note === '!') set({ failed: true });
  if (note !== undefined && note !== '!') void signedInAs(decodeURIComponent(note) || null);
  else void (state.signedIn ? syncNow() : showGuest()); // signed out earlier with the account's data still showing
  Dexie.on('storagemutated', soon);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') void syncNow(); });
}
