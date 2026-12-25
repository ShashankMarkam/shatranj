import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { lureOf } from '../../src/chess/reason';

const fenAfter = (...sans: string[]) => { const c = new Chess(); sans.forEach((s) => c.move(s)); return c.fen(); };

describe('why a move looked right', () => {
  it('names what was taken', () => {
    expect(lureOf(fenAfter('e4', 'd5'), 'e4d5')).toEqual({ key: 'takes', piece: 'p' });
  });
  it('notices a check, for Black too', () => {
    expect(lureOf(fenAfter('e4', 'f6', 'd4'), 'e8f7')).toBeNull();
    expect(lureOf(fenAfter('d4', 'e5', 'dxe5'), 'f8b4')).toEqual({ key: 'check' });
  });
  it('notices a threat to a bigger piece', () => {
    expect(lureOf(fenAfter('e4', 'd5', 'exd5', 'Qxd5'), 'b1c3')).toEqual({ key: 'attacks', piece: 'q' });
  });
  it('notices a developing move and a centre pawn', () => {
    expect(lureOf(fenAfter(), 'g1f3')).toEqual({ key: 'develops', piece: 'n' });
    expect(lureOf(fenAfter(), 'e2e4')).toEqual({ key: 'centre' });
  });
  it('says nothing when there is nothing to see', () => {
    expect(lureOf(fenAfter(), 'a2a3')).toBeNull();
  });
});
