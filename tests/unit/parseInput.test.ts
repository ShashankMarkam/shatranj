import { describe, expect, it } from 'vitest';
import { START, parseInput } from '../../src/chess/parseInput';

describe('parseInput', () => {
  it('reads a PGN into UCI moves from the start position', () => {
    expect(parseInput('1. e4 e5 2. Nf3 *')).toEqual({ start: START, moves: ['e2e4', 'e7e5', 'g1f3'] });
  });
  it('keeps the FEN of a PGN with a setup header', () => {
    const r = parseInput('[SetUp "1"]\n[FEN "4k3/8/8/8/8/8/4P3/4K3 w - - 0 1"]\n\n1. e4 Kd7 *');
    expect(r?.start).toBe('4k3/8/8/8/8/8/4P3/4K3 w - - 0 1');
    expect(r?.moves).toEqual(['e2e4', 'e8d7']);
  });
  it('reads a FEN as a position with no moves', () => {
    expect(parseInput('4k3/8/8/8/8/8/4P3/4K3 w - - 0 1')).toEqual({ start: '4k3/8/8/8/8/8/4P3/4K3 w - - 0 1', moves: [] });
  });
  it('rejects junk and an illegal FEN', () => {
    expect(parseInput('hello world')).toBeNull();
    expect(parseInput('8/8/8/8/8/8/8/8 w - - 0 1')).toBeNull();
    expect(parseInput('   ')).toBeNull();
  });
});
