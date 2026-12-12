import { describe, expect, it } from 'vitest';
import { provisional, rateGame, ratingFromHeader, ratingsHeader, START, update } from '../../src/live/glicko';
import { findPair, tolerance, type Seeker } from '../../src/live/pairing';
import { speedOf } from '../../src/live/game';

describe('Glicko-2', () => {
  it('matches the worked example in Glickman\'s paper', () => {
    const r = update({ rating: 1500, rd: 200, vol: 0.06 }, [
      { r: { rating: 1400, rd: 30, vol: 0.06 }, score: 1 },
      { r: { rating: 1550, rd: 100, vol: 0.06 }, score: 0 },
      { r: { rating: 1700, rd: 300, vol: 0.06 }, score: 0 },
    ]);
    expect(r.rating).toBeCloseTo(1464.06, 1);
    expect(r.rd).toBeCloseTo(151.52, 1);
    expect(r.vol).toBeCloseTo(0.05999, 4);
  });
  it('moves a new player a lot, and an established one a little', () => {
    const opp = { rating: 1500, rd: 50, vol: 0.06 };
    const fresh = update(START, [{ r: opp, score: 1 }]);
    const settled = update({ rating: 1500, rd: 60, vol: 0.06 }, [{ r: opp, score: 1 }]);
    expect(fresh.rating - 1500).toBeGreaterThan(settled.rating - 1500);
    expect(fresh.rd).toBeLessThan(START.rd); // playing makes the rating more certain
  });
  it('a win raises, a loss lowers, a draw against an equal changes almost nothing', () => {
    const me = { rating: 1600, rd: 80, vol: 0.06 };
    const eq = { ...me };
    expect(update(me, [{ r: eq, score: 1 }]).rating).toBeGreaterThan(1600);
    expect(update(me, [{ r: eq, score: 0 }]).rating).toBeLessThan(1600);
    expect(Math.abs(update(me, [{ r: eq, score: 0.5 }]).rating - 1600)).toBeLessThan(0.5);
  });
  it('shows a question mark until the rating settles, and passes ratings in a header', () => {
    expect(provisional(500)).toBe(true);
    expect(provisional(110)).toBe(false);
    const h = ratingsHeader([{ speed: 'blitz', rating: 1523.4, rd: 80.2 }, { speed: 'rapid', rating: 1500, rd: 500 }]);
    expect(h).toBe('blitz=1523:80,rapid=1500:500');
    expect(ratingFromHeader(h, 'blitz')).toEqual({ rating: 1523, prov: false });
    expect(ratingFromHeader(h, 'rapid')).toEqual({ rating: 1500, prov: true });
    expect(ratingFromHeader(h, 'bullet')).toEqual({ rating: 1500, prov: true }); // never played: the starting rating
    expect(ratingFromHeader(null, 'blitz')).toEqual({ rating: 1500, prov: true });
  });
  it('names the speed from the game length', () => {
    expect(speedOf({ base: 60, inc: 0 })).toBe('bullet');
    expect(speedOf({ base: 180, inc: 2 })).toBe('blitz');
    expect(speedOf({ base: 300, inc: 3 })).toBe('blitz');
    expect(speedOf({ base: 600, inc: 0 })).toBe('rapid');
    expect(speedOf({ base: 900, inc: 10 })).toBe('rapid');
    expect(speedOf({ base: 1800, inc: 0 })).toBe('classical');
  });
});

describe('rating a finished game', () => {
  it('the winner gains exactly what the loser loses at equal strength, and a draw between equals moves nobody', () => {
    const r = { rating: 1500, rd: 80, vol: 0.06 };
    const win = rateGame('1-0', r, r);
    expect(win.w.rating).toBeGreaterThan(1500);
    expect(win.w.rating - 1500).toBeCloseTo(1500 - win.b.rating, 6);
    const draw = rateGame('1/2-1/2', r, r);
    expect(Math.abs(draw.w.rating - 1500)).toBeLessThan(0.01);
    expect(rateGame('0-1', r, r).b.rating).toBeGreaterThan(1500);
  });
  it('an upset moves the ratings more than the expected result', () => {
    const strong = { rating: 1800, rd: 80, vol: 0.06 };
    const weak = { rating: 1400, rd: 80, vol: 0.06 };
    expect(rateGame('0-1', strong, weak).b.rating - 1400).toBeGreaterThan(rateGame('1-0', strong, weak).w.rating - 1800);
  });
});

describe('quick pairing', () => {
  const seek = (sub: string, rating: number, since = 0, over: Partial<Seeker> = {}): Seeker => ({ sub, base: 300, inc: 3, rated: true, rating, since, ...over });
  it('pairs the closest ratings with the same clock and the same kind of game', () => {
    const pair = findPair([seek('a', 1500), seek('b', 1700), seek('c', 1560), seek('d', 1500, 0, { base: 600, inc: 0 }), seek('e', 1510, 0, { rated: false })], 0);
    expect(pair?.map((s) => s.sub)).toEqual(['a', 'c']);
  });
  it('starts within 100 points and widens by 50 every five seconds, up to 600', () => {
    const a = seek('a', 1500, 0);
    const b = seek('b', 1700, 0);
    expect(findPair([a, b], 0)).toBeNull();
    expect(findPair([a, b], 9_999)).toBeNull(); // 100 + 1 x 50 = 150 < 200
    expect(findPair([a, b], 10_000)).not.toBeNull(); // 100 + 2 x 50 = 200 >= 200
    expect(tolerance(a, 10 ** 9)).toBe(600);
  });
  it('the player who has waited longer can accept a bigger gap', () => {
    expect(findPair([seek('old', 1500, 0), seek('new', 1800, 100_000)], 100_000)).not.toBeNull();
  });
  it('never pairs a player with themselves, or with someone either has blocked', () => {
    expect(findPair([seek('a', 1500), seek('a', 1500)], 0)).toBeNull();
    expect(findPair([seek('a', 1500), seek('b', 1510)], 0, (x, y) => x === 'a' && y === 'b')).toBeNull();
    expect(findPair([seek('a', 1500), seek('b', 1510), seek('c', 1520)], 0, (x, y) => [x, y].includes('b') && [x, y].includes('a'))?.map((s) => s.sub)).toEqual(['b', 'c']);
  });
});
