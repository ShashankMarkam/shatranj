import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { botConfig } from '../../src/engine/bots';
import { STYLES, slipFor } from '../../src/engine/style';
import { deadDraw, fogged, variantMoves, variantWin } from '../../src/engine/variants';

describe('variants', () => {
  it('a king on a centre square wins King of the Hill', () => {
    const c = new Chess('4k3/8/8/8/8/4K3/8/8 w - - 0 1');
    expect(variantWin('hill', c, 'w', [])).toBe(false);
    c.move('Ke4');
    expect(variantWin('hill', c, 'w', ['Ke4'])).toBe(true);
    expect(variantWin('standard', c, 'w', ['Ke4'])).toBe(false);
  });
  it('the third check wins, counted per side', () => {
    const c = new Chess();
    expect(variantWin('checks', c, 'w', ['Bb5+', 'c6+', 'Qe2+', 'Kf8'])).toBe(false);
    expect(variantWin('checks', c, 'w', ['Bb5+', 'c6', 'Qe2+', 'Kf8', 'Re8+'])).toBe(true);
  });
  it('the bot takes a variant win, and does not hand one over', () => {
    const win = variantMoves('hill', '4k3/8/8/8/8/4K3/8/7R w - - 0 1', [], [{ uci: 'h1h8', cp: 900 }]);
    expect(win.win).toMatch(/^e3(d4|e4)$/);
    // Black's king threatens to step to d5 or e5: only a move that covers both is safe.
    const block = variantMoves('hill', '8/8/4k3/8/8/8/8/K6R w - - 0 1', [], [{ uci: 'a1a2', cp: 5 }, { uci: 'h1h5', cp: 0 }]);
    expect(block.cands.map((c) => c.uci)).not.toContain('a1a2');
  });
  it('a lone king can still reach the hill, and a knight can still check', () => {
    const kings = new Chess('4k3/8/8/8/8/4K3/8/8 w - - 0 1');
    const knight = new Chess('4k3/8/8/8/8/4K3/8/6N1 w - - 0 1');
    expect([deadDraw('standard', knight), deadDraw('hill', kings), deadDraw('checks', knight), deadDraw('checks', kings)]).toEqual([true, false, false, true]);
  });
  it('the two beginner bots are not the same strength', () => {
    const start = new Chess().fen();
    const tara = slipFor(botConfig(350).slipChance, STYLES.tara, start, false);
    const kabir = slipFor(botConfig(550).slipChance, STYLES.kabir, start, false);
    expect(tara - kabir).toBeGreaterThan(0.1);
  });
  it('fog hides what none of your pieces can reach', () => {
    const hidden = fogged(new Chess().fen(), 'w');
    expect(hidden).toContain('e7');
    expect(hidden).toContain('e5');
    expect(hidden).not.toContain('e4');
    expect(hidden).not.toContain('e3');
    expect(hidden).not.toContain('e1');
  });
});
