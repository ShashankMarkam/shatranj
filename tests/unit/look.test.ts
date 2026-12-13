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
