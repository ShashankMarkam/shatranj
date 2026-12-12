import { describe, expect, it } from 'vitest';
import { insightsOf } from '../../src/games/insights';
import type { GameRow } from '../../src/progress/db';

const g = (o: Partial<GameRow>): GameRow => ({ at: '2026-01-01T00:00:00Z', moves: ['e2e4', 'e7e5'], you: 'w', botId: 'asha', botRating: 800, result: '1-0', tc: '10+0', ...o });

describe('insightsOf', () => {
  it('tallies results by colour and finds the best win', () => {
    const r = insightsOf([
      g({}),
      g({ at: '2026-01-02T00:00:00Z', result: '0-1', botRating: 1200 }),
      g({ at: '2026-01-03T00:00:00Z', you: 'b', result: '0-1', botRating: 1000 }),
      g({ at: '2026-01-04T00:00:00Z', result: '1/2-1/2' }),
    ]);
    expect(r.all).toEqual({ n: 4, won: 2, drew: 1, lost: 1 });
    expect(r.white).toEqual({ n: 3, won: 1, drew: 1, lost: 1 });
    expect(r.black).toEqual({ n: 1, won: 1, drew: 0, lost: 0 });
    expect(r.bestWin).toEqual({ botId: 'asha', rating: 1000 });
    expect(r.recent[0]).toBe('drew');
  });

  it('counts first moves as White with points, most played first', () => {
    const r = insightsOf([g({}), g({ result: '1/2-1/2' }), g({ moves: ['d2d4', 'd7d5'], result: '0-1' })]);
    expect(r.openings).toEqual([{ san: 'e4', n: 2, points: 1.5 }, { san: 'd4', n: 1, points: 0 }]);
    expect(r.avgMoves).toBe(1);
  });

  it('is empty-safe', () => {
    const r = insightsOf([]);
    expect(r.total).toBe(0);
    expect(r.bestWin).toBeNull();
    expect(r.avgMoves).toBe(0);
  });
});
