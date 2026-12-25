import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { lureOf } from '../../src/coach/explain';

const after = (...sans: string[]) => { const c = new Chess(); sans.forEach((s) => c.move(s)); return c.fen(); };

describe('why a wrong move looked right', () => {
  it('says only that a capture took something, however badly it went', () => {
    expect(lureOf(after('e4', 'e5', 'Qh5', 'Nc6'), 'h5e5')).toEqual({ key: 'takes', piece: 'p' });
    expect(lureOf(after('e4', 'e5', 'Nf3', 'Bc5', 'Nxe5'), 'c5f2')).toEqual({ key: 'takes', piece: 'p' }); // Black, too
  });
  it('sees a check, a threat and a developing move', () => {
    expect(lureOf(after('e4', 'e5', 'Nf3', 'd6'), 'f1b5')).toEqual({ key: 'check' });
    expect(lureOf(after('e4', 'd5', 'exd5', 'Qxd5'), 'b1c3')).toMatchObject({ key: 'threat', piece: 'q', square: 'd5' });
    expect(lureOf(after(), 'g1f3')).toMatchObject({ key: 'develop' });
  });
  it('sees a piece leaving danger, and a way out of check', () => {
    expect(lureOf(after('e4', 'Nf6', 'e5'), 'f6g8')).toMatchObject({ key: 'escapes', piece: 'n' });
    expect(lureOf(after('e4', 'e5', 'Nf3', 'd6', 'Bb5+'), 'e8e7')).toEqual({ key: 'evades' });
  });
  it('does not call a piece safe that gives check where it can be taken', () => {
    expect(lureOf('3rq3/p5kp/bp3pp1/3np3/2R5/PP2P1N1/4BPPP/2Q3K1 w - - 2 24', 'c4c7')).toEqual({ key: 'check' });
  });
  it('says a quiet move looked safe only when nothing could be taken', () => {
    expect(lureOf(after(), 'a2a3')).toEqual({ key: 'safe' });
    expect(lureOf(after('e4', 'e5', 'Nf3', 'Nf6'), 'a2a3')).toBeNull(); // the pawn on e4 is left to their knight
  });
  it('says nothing about an impossible move', () => {
    expect(lureOf(after(), 'e2e5')).toBeNull();
  });
});
