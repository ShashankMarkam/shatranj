import { useSyncExternalStore } from 'react';

interface InstallEvent extends Event { prompt(): Promise<void> }

let deferred: InstallEvent | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((f) => f());

// Chrome and Edge offer "install" once, early. Keep the event so a button in Settings can use it.
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e as InstallEvent; emit(); });
window.addEventListener('appinstalled', () => { deferred = null; emit(); });

const subscribe = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };

/** A function that opens the browser's install dialog, or null when the browser has none (iPhone, or already installed). */
export function useInstallPrompt(): (() => Promise<void>) | null {
  const e = useSyncExternalStore(subscribe, () => deferred);
  return e ? () => e.prompt() : null;
}

/** True while the device has no connection. */
export function useOnline(): boolean {
  return useSyncExternalStore(
    (f) => { window.addEventListener('online', f); window.addEventListener('offline', f); return () => { window.removeEventListener('online', f); window.removeEventListener('offline', f); }; },
    () => navigator.onLine,
  );
}
