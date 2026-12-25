import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../src/sync/snapshot', async () => {
  const { EMPTY } = await import('../../src/sync/merge');
  return { readSnapshot: async () => ({ ...EMPTY, progress: [{ lessonId: 'a' }] }), applySnapshot: async () => undefined };
});
vi.mock('../../src/games/online', () => ({ clearOnline: async () => undefined }));
afterEach(() => { vi.unstubAllGlobals(); localStorage.clear(); });

describe('an account deleted on another device', () => {
  it('is signed out here, not uploaded again', async () => {
    localStorage.setItem('shatranj-account', JSON.stringify({ name: 'Al', saved: true }));
    const calls: string[] = [];
    vi.stubGlobal('fetch', async (url: string, o: { method: string }) => { calls.push(`${o.method} ${url}`); return Response.json({ data: null }); });
    const { syncNow } = await import('../../src/sync/account');
    await syncNow();
    expect(calls).toEqual(['GET /api/sync', 'DELETE /api/session']);
    expect(localStorage.getItem('shatranj-account')).toBeNull();
  });
  it('does not sign out a new account that had nothing to save yet', async () => {
    localStorage.setItem('shatranj-account', JSON.stringify({ name: 'Al' }));
    const { EMPTY } = await import('../../src/sync/merge');
    vi.resetModules();
    vi.doMock('../../src/sync/snapshot', () => ({ readSnapshot: async () => EMPTY, applySnapshot: async () => undefined }));
    vi.stubGlobal('fetch', async () => Response.json({ data: null }));
    const { syncNow } = await import('../../src/sync/account');
    await syncNow();
    await syncNow();
    expect(localStorage.getItem('shatranj-account')).not.toBeNull();
  });
});
