import { describe, expect, it } from 'vitest';
import { lookFirst } from '../../src/chess/look';

describe('lookFirst', () => {
  it('lists my captures and what the other side could capture', () => {
    const l = lookFirst('4k3/8/8/3p4/4P3/8/8/4K3 w - - 0 1');
    expect(l.captures).toEqual(['exd5']);
    expect(l.threats).toEqual([{ from: 'd5', piece: 'p', to: 'e4', target: 'p' }]);
    expect(l.checks).toEqual([]);
    expect(l.inCheck).toBe(false);
  });

  it('knows when I am in check and lists my checking moves', () => {
    expect(lookFirst('4r1k1/8/8/8/8/8/8/4K3 w - - 0 1').inCheck).toBe(true);
    expect(lookFirst('6k1/8/8/8/8/8/8/R3K3 w - - 0 1').checks).toContain('Ra8+');
  });
});

describe('lookFirst squares', () => {
  it('gives the squares of each check and capture so the board can draw them', () => {
    const l = lookFirst('6k1/8/8/8/8/8/8/R3K3 w - - 0 1');
    expect(l.checkMoves).toContainEqual({ san: 'Ra8+', from: 'a1', to: 'a8' });
    const c = lookFirst('4k3/8/8/3p4/4P3/8/8/4K3 w - - 0 1');
    expect(c.captureMoves).toEqual([{ san: 'exd5', from: 'e4', to: 'd5' }]);
  });
});
