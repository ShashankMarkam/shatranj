import { describe, expect, it } from 'vitest';
import { looseAfter } from '../../src/chess/nudge';
import { reasonFor } from '../../src/chess/reason';

describe('blunder nudge', () => {
  it('flags a queen walked into a pawn', () => {
    expect(looseAfter('4k3/8/4p3/8/8/8/8/3QK3 w - - 0 1', 'd1d5')).toMatchObject({ piece: 'q', square: 'd5', attacker: 'p' });
  });
  it('stays quiet on a safe move', () => {
    expect(looseAfter('4k3/8/4p3/8/8/8/8/3QK3 w - - 0 1', 'd1d2')).toBeNull();
  });
  it('stays quiet on an even trade', () => {
    expect(looseAfter('4k3/8/8/3b4/8/2NP4/8/4K3 w - - 0 1', 'c3e4')).toBeNull();
  });
});

describe('reason for a worse move', () => {
  it('names the hanging piece first', () => {
    expect(reasonFor('4k3/8/4p3/8/8/8/8/3QK3 w - - 0 1', 'd1d5', 'd1d2').key).toBe('hang');
  });
  it('says when the best move was mate', () => {
    expect(reasonFor('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', 'g1h1', 'a1a8')).toMatchObject({ key: 'mate', params: { san: 'Ra8#' } });
  });
  it('says when the best move won a piece', () => {
    expect(reasonFor('4k3/8/8/3n4/8/8/8/3RK3 w - - 0 1', 'e1f1', 'd1d5').key).toBe('winPiece');
  });
});

describe('reason from the position reader', () => {
  it('says what the better move would have given you', () => {
    const r = reasonFor('4k3/8/8/3p4/8/8/8/3RK3 w - - 0 1', 'e1f1', 'd1d5');
    expect(r.key).toBe('gains');
    expect(r.extra?.id).toBe('files');
  });
});
