import { describe, expect, it } from 'vitest';
import { captures, makeSolo, play, stuck, type SoloPiece } from '../../src/minigames/solo';

function solvable(pieces: SoloPiece[]): boolean {
  if (pieces.length === 1) return true;
  return pieces.some((p) => captures(pieces, p.sq).some((to) => solvable(play(pieces, p.sq, to))));
}

describe('solo chess', () => {
  it('every generated board can be solved', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const board = makeSolo(3 + (seed % 5), seed);
      expect(board).toHaveLength(3 + (seed % 5));
      expect(new Set(board.map((p) => p.sq)).size).toBe(board.length);
      expect(board.filter((p) => p.kind === 'K').length).toBeLessThanOrEqual(1);
      expect(solvable(board)).toBe(true);
    }
  });
  it('a piece stops after two captures and a king is never taken', () => {
    const two: SoloPiece[] = [{ sq: 0, kind: 'R', used: 2 }, { sq: 7, kind: 'K', used: 0 }];
    expect(captures(two, 0)).toEqual([]);
    expect(captures([{ sq: 0, kind: 'R', used: 0 }, { sq: 7, kind: 'K', used: 0 }], 0)).toEqual([]);
    expect(stuck(two)).toBe(true);
  });
});
