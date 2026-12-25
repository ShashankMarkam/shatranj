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
