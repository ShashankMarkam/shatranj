import { useSyncExternalStore } from 'react';
import { grantEventStamp } from '../stamps/award';
import { announceStamps } from '../stamps/events';

export type ThemeChoice = 'system' | 'light' | 'dark';
const KEY = 'shala-theme';
const listeners = new Set<() => void>();

export function getThemeChoice(): ThemeChoice {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'light' || v === 'dark' ? v : 'system';
  } catch {
    return 'system';
  }
}

/** True when the dark palette is showing right now (choice, or the device setting when "system"). */
export function isDarkNow(choice: ThemeChoice = getThemeChoice()): boolean {
  if (choice === 'dark') return true;
  if (choice === 'light') return false;
  return typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches;
}

export function applyTheme(choice: ThemeChoice = getThemeChoice()): void {
  const root = document.documentElement;
  if (choice === 'system') root.removeAttribute('data-theme');
  else root.setAttribute('data-theme', choice);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', isDarkNow(choice) ? '#172233' : '#F8F6F1');
}

export function setThemeChoice(choice: ThemeChoice): void {
  try {
    if (choice === 'system') localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, choice);
  } catch {
    /* private mode: the choice just lasts until reload */
  }
  applyTheme(choice);
  listeners.forEach((l) => l());
  if (choice === 'dark') void grantEventStamp('dark-mode').then(announceStamps);
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

/** Current choice, re-rendering when it changes. */
export function useThemeChoice(): ThemeChoice {
  return useSyncExternalStore(subscribe, getThemeChoice, () => 'system');
}

/** Flip between light and dark based on what is showing now. */
export function toggleTheme(): void {
  setThemeChoice(isDarkNow() ? 'light' : 'dark');
}
