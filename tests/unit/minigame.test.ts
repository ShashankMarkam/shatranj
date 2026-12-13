import { describe, expect, it } from 'vitest';
import { KINDS, distances, fenOf, indexOf, makeLevel, nameOf, reach } from '../../src/minigames/collect';

describe('mini-game collect', () => {
  it('knows how far each piece reaches', () => {
    expect(reach('rook', indexOf('d4'))).toHaveLength(14);
    expect(reach('knight', indexOf('a1')).map(nameOf).sort()).toEqual(['b3', 'c2']);
    expect(reach('king', indexOf('e4'))).toHaveLength(8);
    expect(reach('queen', indexOf('d4'))).toHaveLength(27);
    expect(reach('bishop', indexOf('a1'))).toHaveLength(7);
  });
  it('counts the fewest moves', () => {
    expect(distances('rook', indexOf('a1'))[indexOf('h8')]).toBe(2);
    expect(distances('knight', indexOf('a1'))[indexOf('h8')]).toBe(6);
  });
  it('makes the same level for the same seed, with five reachable stars', () => {
    for (const kind of KINDS) {
      const a = makeLevel(kind, 42);
      expect(makeLevel(kind, 42)).toEqual(a);
      expect(new Set(a.stars).size).toBe(5);
      expect(a.stars).not.toContain(a.start);
      expect(Number.isFinite(a.par)).toBe(true);
      expect(a.par).toBeGreaterThanOrEqual(3);
    }
  });
  it('keeps a bishop on its own colour', () => {
    const l = makeLevel('bishop', 7);
    const colour = (s: number) => ((s % 8) + Math.floor(s / 8)) % 2;
    expect(l.stars.every((s) => colour(s) === colour(l.start))).toBe(true);
  });
  it('draws only the piece', () => {
    expect(fenOf('rook', indexOf('a1'))).toBe('8/8/8/8/8/8/8/R7 w - - 0 1');
    expect(fenOf('knight', indexOf('h8'))).toBe('7N/8/8/8/8/8/8/8 w - - 0 1');
  });
});
