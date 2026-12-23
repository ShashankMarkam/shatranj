import { describe, it, expect } from 'vitest';
import { Chess } from 'chess.js';
import { parseInfo, toWhite, scoreToCp, winPercent, barShare, formatScore } from '../../src/engine/score';
import { classify, winLoss, moveAccuracy, averageAccuracy } from '../../src/engine/review';
import { botConfig, pickBotMove } from '../../src/engine/bots';
import { SAMPLE_GAME } from '../../src/engine/lastGame';

describe('parseInfo', () => {
  it('reads cp, depth, multipv and pv', () => {
    const i = parseInfo('info depth 10 seldepth 21 multipv 2 score cp -35 nodes 25009 nps 274824 pv e2e4 e7e5 g1f3');
    expect(i).toEqual({ depth: 10, multipv: 2, score: { cp: -35 }, pv: ['e2e4', 'e7e5', 'g1f3'] });
  });
  it('reads mate scores and defaults multipv to 1', () => {
    expect(parseInfo('info depth 5 score mate 3 pv d1h5')?.score).toEqual({ mate: 3 });
    expect(parseInfo('info depth 5 score mate -2 pv d1h5')?.multipv).toBe(1);
  });
  it('ignores lines without a score', () => {
    expect(parseInfo('info string NNUE evaluation using nn.nnue')).toBeNull();
    expect(parseInfo('bestmove e2e4')).toBeNull();
    expect(parseInfo('info depth 3 currmove e2e4 currmovenumber 1')).toBeNull();
  });
});

describe('score from White\'s point of view', () => {
  it('flips when Black is to move', () => {
    expect(toWhite({ cp: 120 }, 'w')).toEqual({ cp: 120 });
    expect(toWhite({ cp: 120 }, 'b')).toEqual({ cp: -120 });
    expect(toWhite({ mate: 2 }, 'b')).toEqual({ mate: -2 });
  });
  it('a Black-to-move position where Black is winning reads negative for White', () => {
    const fen = '6k1/8/8/8/8/8/5q2/7K b - - 0 1';
    const turn = new Chess(fen).turn();
    expect(scoreToCp(toWhite({ cp: 900 }, turn))).toBeLessThan(0);
  });
  it('mates dominate and shorter mates are bigger', () => {
    expect(scoreToCp({ mate: 1 })).toBeGreaterThan(scoreToCp({ mate: 5 }));
    expect(scoreToCp({ mate: -1 })).toBeLessThan(0);
    expect(scoreToCp({ mate: 5 })).toBeGreaterThan(5000);
  });
  it('win percent is symmetric and bounded', () => {
    expect(winPercent(0)).toBeCloseTo(50, 5);
    expect(winPercent(300) + winPercent(-300)).toBeCloseTo(100, 5);
    expect(winPercent(99999)).toBeLessThan(100.01);
  });
  it('the bar never disappears', () => {
    expect(barShare({ mate: 1 })).toBe(96);
    expect(barShare({ mate: -1 })).toBe(4);
    expect(barShare({ cp: 0 })).toBeCloseTo(50, 5);
  });
  it('formats scores', () => {
    expect(formatScore({ cp: 34 })).toBe('+0.3');
    expect(formatScore({ cp: -120 })).toBe('-1.2');
    expect(formatScore({ cp: 0 })).toBe('0.0');
    expect(formatScore({ cp: -4 })).toBe('0.0');
    expect(formatScore({ cp: 4 })).toBe('0.0');
    expect(formatScore({ mate: 3 })).toBe('M3');
    expect(formatScore({ mate: -2 })).toBe('-M2');
    expect(formatScore({ cp: 10000 })).toBe('1-0');
    expect(formatScore({ cp: -10000 })).toBe('0-1');
  });
});

describe('move classes', () => {
  it('measures only what the mover lost', () => {
    expect(winLoss({ cp: 0 }, { cp: -300 }, 'w')).toBeGreaterThan(15);
    expect(winLoss({ cp: 0 }, { cp: 300 }, 'b')).toBeGreaterThan(15);
    expect(winLoss({ cp: 0 }, { cp: 300 }, 'w')).toBe(0);
  });
  it('uses 5, 10 and 15 point thresholds', () => {
    expect(classify(0, true)).toBe('top');
    expect(classify(2, false)).toBe('good');
    expect(classify(5, false)).toBe('inaccuracy');
    expect(classify(10, false)).toBe('mistake');
    expect(classify(15, false)).toBe('blunder');
    expect(classify(30, true)).toBe('blunder');
  });
  it('accuracy falls as loss grows', () => {
    expect(moveAccuracy(0)).toBeGreaterThan(99);
    expect(moveAccuracy(30)).toBeLessThan(moveAccuracy(10));
    expect(averageAccuracy([])).toBeNull();
    expect(averageAccuracy([0, 0])).toBeGreaterThan(99);
  });
});

describe('bots', () => {
  it('weak bots do not use UCI_Elo (its floor is 1320)', () => {
    for (const r of [800, 1100]) {
      const c = botConfig(r);
      expect(c.options.UCI_LimitStrength).toBe(false);
      expect(c.options).not.toHaveProperty('UCI_Elo');
      expect(c.multiPv).toBeGreaterThan(1);
      expect(c.slipChance).toBeGreaterThan(0);
    }
  });
  it('stronger bots use UCI_Elo at their rating', () => {
    expect(botConfig(1400).options).toMatchObject({ UCI_LimitStrength: true, UCI_Elo: 1400 });
    expect(botConfig(1700).options.UCI_Elo).toBe(1700);
    expect(botConfig(1700).slipChance).toBe(0);
  });
  it('lower ratings are weaker', () => {
    expect(botConfig(800).slipChance).toBeGreaterThan(botConfig(1100).slipChance);
    expect(Number(botConfig(800).options['Skill Level'])).toBeLessThan(Number(botConfig(1100).options['Skill Level']));
  });
  const cands = [{ uci: 'e2e4', cp: 30 }, { uci: 'd2d4', cp: 20 }, { uci: 'a2a3', cp: -500 }];
  it('plays the best move unless it slips', () => {
    expect(pickBotMove(cands, 0, () => 0)).toBe('e2e4');
    expect(pickBotMove(cands, 0.3, () => 0.9)).toBe('e2e4');
  });
  it('a slip picks another candidate but never a huge blunder', () => {
    for (const r of [0, 0.4, 0.99]) {
      const m = pickBotMove(cands, 1, () => r);
      expect(m).toBe('d2d4');
    }
  });
  it('handles no and single candidates', () => {
    expect(pickBotMove([], 1, () => 0)).toBeNull();
    expect(pickBotMove([cands[0]], 1, () => 0)).toBe('e2e4');
  });
});

describe('sample game', () => {
  it('is legal from the start position', () => {
    const c = new Chess();
    for (const u of SAMPLE_GAME.moves) expect(c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] })).toBeTruthy();
  });
});
