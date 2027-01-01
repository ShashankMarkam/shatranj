import { beforeEach, describe, expect, it, vi } from 'vitest';
import { updateSettings } from '../../src/progress/settings';
import { levelForSelf, repairStartLevel, setSelfRating } from '../../src/rating/self';

const store = vi.hoisted(() => ({ row: undefined as { startLevel?: number } | undefined }));
vi.mock('../../src/progress/db', () => ({
  db: { transaction: async (_mode: unknown, _table: unknown, fn: () => Promise<unknown>) => fn(), settings: { get: async () => store.row, put: async (r: { startLevel?: number }) => { store.row = r; } } },
}));

const level = async () => store.row?.startLevel;

describe('starting level', () => {
  beforeEach(() => { store.row = undefined; });

  it('a player who says 1200 starts well past the first lessons', async () => {
    await setSelfRating(1200, 'other');
    expect(await level()).toBe(levelForSelf(1200, 'other'));
    expect(await level()).toBeGreaterThan(3);
  });

  it('repairs a player whose level was reset to 1 while the rating stayed', async () => {
    await setSelfRating(1200, 'other');
    await updateSettings({ startLevel: 1 });
    await repairStartLevel();
    expect(await level()).toBe(levelForSelf(1200, 'other'));
  });

  it('leaves real beginners and higher levels alone', async () => {
    await setSelfRating(300, 'other');
    await repairStartLevel();
    expect(await level()).toBe(1);
    await updateSettings({ startLevel: 4, selfRating: 1200 });
    await repairStartLevel();
    expect(await level()).toBe(4);
  });
});
