import { describe, expect, it } from 'vitest';
import en from '../../src/i18n/en.json';
import hi from '../../src/i18n/hi.json';
import { gameFacts, puzzleFacts } from '../../src/stamps/award';
import { SCENES } from '../../src/stamps/scenes';
import { nextStreak } from '../../src/progress/streak';
import { STAMPS, STAMP_IDS, type StampSnapshot } from '../../src/stamps/catalog';

const none: StampSnapshot = {
  lessons: 0, perfectLessons: 0, units: 0, bestStreak: 0, xp: 0, ratingImported: false, puzzles: 0, puzzleRun: 0, puzzleRating: 0, storm: 0,
  games: 0, wins: 0, draws: 0, bestBotBeaten: 0, fastestWin: 0, longestGame: 0, queenWins: 0, ratedGames: 0, reviews: 0, openingLines: 0, endgames: 0,
};
const earnedWith = (s: Partial<StampSnapshot>) =>
  STAMPS.filter((d) => d.earned?.({ ...none, ...s })).map((d) => d.id);

describe('nextStreak', () => {
  it('starts at 1', () => expect(nextStreak(undefined, '2026-12-10')).toEqual({ current: 1, best: 1, lastActiveDate: '2026-12-10', freezes: 0, freezeUsedDates: [] }));
  it('does not count a second lesson on the same day', () => {
    const prev = { current: 4, best: 4, lastActiveDate: '2026-12-10', freezes: 0, freezeUsedDates: [] };
    expect(nextStreak(prev, '2026-12-10').current).toBe(4);
  });
  it('adds one for the next day, across a month end', () => {
    expect(nextStreak({ current: 2, best: 5, lastActiveDate: '2026-11-30' }, '2026-12-01')).toEqual({ current: 3, best: 5, lastActiveDate: '2026-12-01', freezes: 0, freezeUsedDates: [] });
  });
  it('restarts after a missed day but keeps the best', () => {
    expect(nextStreak({ current: 9, best: 9, lastActiveDate: '2026-12-01' }, '2026-12-05')).toEqual({ current: 1, best: 9, lastActiveDate: '2026-12-05', freezes: 0, freezeUsedDates: [] });
  });
});

describe('stamp catalog', () => {
  it('has unique ids', () => expect(new Set(STAMP_IDS).size).toBe(STAMP_IDS.length));
  it('earns nothing with no progress', () => expect(earnedWith({})).toEqual([]));
  it('earns the first lesson stamp after one lesson', () => expect(earnedWith({ lessons: 1 })).toEqual(['first-lesson']));
  it('earns perfect, streak and xp stamps from their own numbers', () => {
    expect(earnedWith({ perfectLessons: 1 })).toEqual(['perfect-lesson']);
    expect(earnedWith({ bestStreak: 7 })).toEqual(['streak-3', 'streak-7']);
    expect(earnedWith({ xp: 100 })).toEqual(['xp-100']);
    expect(earnedWith({ ratingImported: true })).toEqual(['rating-imported']);
  });
  it('gives every stamp a picture, a name, a how-to and a meaning in both languages', () => {
    for (const id of STAMP_IDS) {
      expect(SCENES[id], id).toBeDefined();
      for (const lang of [en, hi] as Record<string, unknown>[]) for (const k of ['name', 'how', 'why']) expect(lang[`stamp.${id}.${k}`], `${id}.${k}`).toBeTruthy();
    }
  });
});

describe('stamp facts', () => {
  it('reads games: wins, draws, fast wins and a pawn that became your queen', () => {
    const g = (over: object) => ({ moves: Array.from({ length: 40 }, () => 'e2e4'), you: 'w' as const, result: '1-0' as const, botRating: 1100, ...over });
    expect(gameFacts([])).toEqual({ games: 0, wins: 0, draws: 0, bestBotBeaten: 0, fastestWin: 0, longestGame: 0, queenWins: 0 });
    const f = gameFacts([g({}), g({ result: '1/2-1/2', moves: Array.from({ length: 121 }, () => 'e2e4') }), g({ result: '0-1', botRating: 1700 }), g({ moves: ['a7a8q', 'e7e5'], botRating: 1400 })]);
    expect(f).toEqual({ games: 4, wins: 2, draws: 1, bestBotBeaten: 1400, fastestWin: 1, longestGame: 61, queenWins: 1 });
    // the opponent's promotion does not count
    expect(gameFacts([g({ moves: ['e2e4', 'a2a1q'] })]).queenWins).toBe(0);
  });
  it('reads puzzles: the longest run and the highest rating', () => {
    const log = [true, true, false, true, true, true].map((correct, i) => ({ correct, ratingAfter: 1000 + (i === 1 ? 90 : i) }));
    expect(puzzleFacts(log)).toEqual({ puzzleRun: 3, puzzleRating: 1090 });
  });
});
