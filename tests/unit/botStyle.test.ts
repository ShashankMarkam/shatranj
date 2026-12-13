import { describe, expect, it } from 'vitest';
import { NEUTRAL, STYLES, pickStyled, slipFor, styleOf, thinkDelay } from '../../src/engine/style';

// White queen on d1 can go to d5 (taken by the e6 pawn) or d2 (safe); a pawn capture is also on offer.
const FEN = '4k3/8/4p3/8/8/8/8/3QK3 w - - 0 1';
const safe = { uci: 'd1d2', cp: -10 };
const hangs = { uci: 'd1d5', cp: 0 };

describe('bot style', () => {
  it('a careful bot avoids giving a piece away', () => {
    for (const r of [0.05, 0.5, 0.95]) expect(pickStyled(FEN, [hangs, safe], 0, STYLES.meera, 20, () => r)).toBe('d1d2');
  });
  it('slips only when the roll says so, and never to a disaster', () => {
    const cands = [safe, hangs, { uci: 'e1e2', cp: -900 }];
    expect(pickStyled(FEN, cands, 0.5, NEUTRAL, 20, () => 0.1)).not.toBe('e1e2');
    expect(pickStyled(FEN, cands, 0, NEUTRAL, 20, () => 0.1)).toBeTruthy();
  });
  it('returns the only move, and null for none', () => {
    expect(pickStyled(FEN, [safe], 1, NEUTRAL, 0, () => 0)).toBe('d1d2');
    expect(pickStyled(FEN, [], 1, NEUTRAL, 0, () => 0)).toBeNull();
  });
  it('an endgame bot slips less on a thin board and more with the pieces on', () => {
    expect(slipFor(0.2, STYLES.dev, FEN, false)).toBeLessThan(0.2);
    expect(slipFor(0.2, STYLES.dev, 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', false)).toBeGreaterThan(0.2);
    expect(slipFor(0.2, NEUTRAL, FEN, true)).toBeGreaterThan(0.2);
  });
  it('thinks fast on a recapture and always within bounds', () => {
    const quick = thinkDelay(NEUTRAL, '4k3/8/4p3/3q4/8/8/8/3QK3 w - - 0 1', 'd1d5', 'e6d5', () => 0.5, false);
    const slow = thinkDelay(NEUTRAL, 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 'e2e4', undefined, () => 0.9, false);
    expect(quick).toBeLessThan(slow);
    for (const ms of [quick, slow]) { expect(ms).toBeGreaterThanOrEqual(250); expect(ms).toBeLessThanOrEqual(3000); }
  });
  it('knows each bot by name', () => {
    expect(styleOf('rohan').attack).toBeGreaterThan(styleOf('meera').attack);
    expect(styleOf('nobody')).toBe(NEUTRAL);
  });
});
