import { useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';

let ready = false;
const listeners = new Set<() => void>();

/** Watch for a new version taking over. The first install is not an update, so only a change of an existing controller counts. */
export function watchForUpdates(): void {
  if (!('serviceWorker' in navigator) || !navigator.serviceWorker.controller) {
    // first visit: wait for the worker to take control, then start watching
    navigator.serviceWorker?.addEventListener('controllerchange', watchForUpdates, { once: true });
    return;
  }
  navigator.serviceWorker.addEventListener('controllerchange', () => { ready = true; listeners.forEach((f) => f()); });
}

/** An app resumed from the background loads no page, so it would never ask for a new version: ask each time it comes back. */
export function checkOnReturn(registration: Pick<ServiceWorkerRegistration, 'update'>): void {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void registration.update().catch(() => undefined);
  });
}

// An open copy of the app asks for a file that a newer version has replaced: Vite reports it here.
let missingFile = false;
window.addEventListener('vite:preloadError', () => { missingFile = true; });

let decided: boolean | undefined;
/** After a crash: true when a file was missing and a reload into the new version is worth trying. Once a minute at most, so it can never loop. */
export function shouldReload(): boolean {
  if (!missingFile) return false;
  if (decided !== undefined) return decided; // one answer per page load, however often the crash page renders
  try {
    decided = !(Date.now() - Number(sessionStorage.getItem('reloadedAt')) < 60_000);
    if (decided) sessionStorage.setItem('reloadedAt', String(Date.now()));
  } catch { decided = false; } // no storage, no way to count: show the crash page instead
  return decided;
}

/** "A new version is ready" with a button to reload. Never reloads by itself. */
export function UpdateToast() {
  const { t } = useTranslation();
  const show = useSyncExternalStore((f) => { listeners.add(f); return () => { listeners.delete(f); }; }, () => ready);
  if (!show) return null;
  return (
    <div className="update-toast" role="status">
      <span>{t('update.ready')}</span>
      <button type="button" className="btn compact" onClick={() => window.location.reload()}>{t('update.reload')}</button>
    </div>
  );
}
