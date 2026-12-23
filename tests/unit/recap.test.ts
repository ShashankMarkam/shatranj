import { describe, expect, it } from 'vitest';
import { recapOf } from '../../src/games/recap';

describe('year recap', () => {
  it('counts only that year and the strongest bot you beat', () => {
    const g = (at: string, result: '1-0' | '0-1', botRating: number) => ({ at, result, you: 'w' as const, botId: 'dev', botRating, moves: ['e2e4', 'e7e5', 'g1f3'], tc: 'none' });
    const r = recapOf('2026', [g('2026-02-01', '1-0', 800), g('2026-03-01', '0-1', 2000), g('2025-12-01', '1-0', 2500)],
      [{ puzzleId: 'a', at: '2026-01-02', correct: true }, { puzzleId: 'b', at: '2026-01-02', correct: false }],
      [{ date: '2026-01-02', xp: 10, lessons: 1, puzzles: 1, goalMet: true }, { date: '2025-01-02', xp: 99, lessons: 9, puzzles: 9, goalMet: true }]);
    expect(r).toMatchObject({ days: 1, xp: 10, lessons: 1, puzzles: 1, games: 2, wins: 1, longest: 2, beaten: { botRating: 800 } });
  });
});
