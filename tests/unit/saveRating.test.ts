import { beforeEach, describe, expect, it, vi } from 'vitest';
import { saveRating } from '../../src/rating/saveRating';
import type { RatingResult } from '../../src/rating/types';

const put = vi.hoisted(() => vi.fn());
vi.mock('../../src/progress/db', () => ({ db: { rating: { put } } }));

const base: RatingResult = { site: 'lichess', username: 'someone', fetchedAt: '2026-12-11T10:00:00.000Z', via: 'proxy' };
beforeEach(() => put.mockReset());

describe('saveRating', () => {
  it('stores only ratings, the choice, the level and the date (never the via, never games)', async () => {
    const row = await saveRating({ ...base, rapid: { rating: 1200, games: 80, provisional: false } });
    expect(put).toHaveBeenCalledWith(row);
    expect(row).toEqual({
      key: 'main', site: 'lichess', username: 'someone',
      rapid: { rating: 1200, games: 80, provisional: false }, blitz: undefined,
      used: 'rapid', mappedLevel: 4, readAt: '2026-12-11T10:00:00.000Z',
    });
    expect(row).not.toHaveProperty('via');
  });

  it('stores used = null and level 1 when no rating is usable', async () => {
    const row = await saveRating({ ...base, rapid: { rating: 1500, games: 4, provisional: true } });
    expect(row).toMatchObject({ used: null, mappedLevel: 1 });
  });
});
