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
