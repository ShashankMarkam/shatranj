import { useCallback, useEffect, useState } from 'react';
import type { TFunction } from 'i18next';
import type { IconName } from '../app/Icon';

export type Role = '' | 'member' | 'coordinator' | 'admin' | 'owner';
export const runsEvents = (r: Role) => r === 'coordinator' || r === 'admin' || r === 'owner';
export const isAdmin = (r: Role) => r === 'admin' || r === 'owner';

export interface Person { username: string; displayName: string; avatar: string; flair?: string }
export interface ClubProfile { name: string; description: string; about: string; icon: string; category: string; country: string; private: boolean }
export interface ClubDetail {
  club: ClubProfile & { id: number; owner: string };
  role: Role;
  count: number;
  mute: number;
  requested: boolean;
  invited: boolean;
  members: (Person & { role: Role })[];
  admins: (Person & { role: Role })[];
  invite: string;
  requests: (Person & { message: string })[];
  log: { actor: string | null; action: string; target: string | null; at: number }[];
}
export interface ClubRow { id: number; name: string; description: string; icon: string; category: string; country: string; private: boolean; members: number; friends: number; joined: boolean; runs: boolean }

export const CATEGORIES = ['general', 'school', 'city', 'work', 'team', 'fun'];
export const COUNTRIES = 'IN US GB CA AU NZ IE DE FR ES IT PT NL BE CH AT SE NO DK FI PL CZ HU RO GR TR RU UA IL AE SA QA EG ZA NG KE MA BR AR CL CO PE MX CU JP CN KR PH VN TH MY SG ID PK BD LK NP IR IQ KZ UZ AM GE AZ RS HR SI BG IS'.split(' ');
export const CLUB_ICONS: IconName[] = ['person', 'ghoda', 'crown', 'shield', 'diya', 'kamal', 'chai', 'patang', 'surya', 'chand', 'kalash', 'goti'];
export const countryName = (code: string, lang: string): string => (code ? new Intl.DisplayNames([lang], { type: 'region' }).of(code) ?? code : '');

/** Reads an address, again on `again()` and every `every` ms while the page is in front. null: it could not be read. */
export function useApi<T>(url: string, every = 0): [T | null | undefined, () => void] {
  const [got, setGot] = useState<{ url: string; data: T | null }>();
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    let live = true;
    const read = () => void fetch(url)
      .then((r) => (r.ok ? (r.json() as Promise<T>) : null))
      .catch(() => null)
      // a missed refresh keeps what is on screen
      .then((data) => { if (live) setGot((old) => (data === null && old?.url === url && old.data !== null ? old : { url, data })); });
    const first = setTimeout(read, 0);
    const timer = every ? setInterval(() => { if (document.visibilityState === 'visible') read(); }, every) : undefined;
    return () => { live = false; clearTimeout(first); clearInterval(timer); };
  }, [url, every, turn]);
  return [got?.url === url ? got.data : undefined, useCallback(() => setTurn((x) => x + 1), [])];
}

const ERRORS = ['name', 'taken', 'limit', 'full', 'slow', 'players', 'illegal', 'turn', 'notFriend', 'member'];
/** Sends a change. `error` is the text to show, empty when it worked. */
export async function send(t: TFunction, url: string, body: unknown): Promise<{ error: string; data: Record<string, unknown> }> {
  try {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const data = ((await r.json().catch(() => ({}))) ?? {}) as Record<string, unknown>;
    if (r.ok) return { error: '', data };
    const code = String(data.error);
    return { error: t(ERRORS.includes(code) ? `club.err.${code}` : 'friends.errGeneric'), data };
  } catch {
    return { error: t('friends.errGeneric'), data: {} };
  }
}
export const when = (ms: number, lang: string): string => new Date(ms).toLocaleString(lang, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
