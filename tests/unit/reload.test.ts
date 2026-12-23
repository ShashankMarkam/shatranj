import { afterEach, expect, it, vi } from 'vitest';

afterEach(() => vi.useRealTimers());

it('reloads after a crash only when a file was missing, and never twice in a row', async () => {
  vi.useFakeTimers({ now: 1_800_000_000_000 });
  const pageLoad = async () => { vi.resetModules(); return (await import('../../src/app/update')).shouldReload; };
  const missing = () => window.dispatchEvent(new Event('vite:preloadError'));

  let shouldReload = await pageLoad();
  expect(shouldReload()).toBe(false); // an ordinary crash
  missing();
  expect([shouldReload(), shouldReload()]).toEqual([true, true]);

  shouldReload = await pageLoad();
  missing();
  expect(shouldReload()).toBe(false); // still broken right after the reload: show the crash page

  vi.advanceTimersByTime(120_000);
  shouldReload = await pageLoad();
  missing();
  expect(shouldReload()).toBe(true); // a later update
});
