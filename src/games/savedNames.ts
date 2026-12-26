import type { Site } from './importer';

/** The usernames you have looked up, per site, newest first. On this device only; the name's prefix lets Reset clear it. */
const KEY = 'shatranj-import-names';
const MOST = 5;
type Online = Exclude<Site, 'pgn'>;

function all(): Partial<Record<Online, string[]>> {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    return v && typeof v === 'object' ? v : {};
  } catch {
    return {};
  }
}

export function savedNames(site: Online): string[] {
  const list = all()[site];
  return Array.isArray(list) ? list.filter((x) => typeof x === 'string') : [];
}

function put(site: Online, list: string[]): string[] {
  try { localStorage.setItem(KEY, JSON.stringify({ ...all(), [site]: list })); } catch { /* storage blocked: not remembered */ }
  return list;
}

const others = (site: Online, name: string) => savedNames(site).filter((x) => x.toLowerCase() !== name.toLowerCase());

export const saveName = (site: Online, name: string): string[] => put(site, [name.trim(), ...others(site, name.trim())].slice(0, MOST));
export const removeName = (site: Online, name: string): string[] => put(site, others(site, name));

/** Usernames you have said are your own. Only their games may count as your mistakes. */
const MINE = 'shatranj-import-mine';
const tag = (site: Online, name: string) => `${site}:${name.trim().toLowerCase()}`;
function mine(): string[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(MINE) ?? '[]');
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}
export const isMine = (site: Online, name: string): boolean => mine().includes(tag(site, name));
/** The account you said is yours, to open its games without asking. */
export function myAccount(): { site: Online; name: string } | null {
  for (const site of ['lichess', 'chesscom'] as const) { const name = savedNames(site).find((x) => isMine(site, x)); if (name) return { site, name }; }
  return null;
}
export function setMine(site: Online, name: string): void {
  if (isMine(site, name)) return;
  try { localStorage.setItem(MINE, JSON.stringify([...mine(), tag(site, name)])); } catch { /* storage blocked: it asks again next time */ }
}
