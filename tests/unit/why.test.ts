import { describe, expect, it } from 'vitest';
import { whyWrong } from '../../src/chess/why';

describe('whyWrong', () => {
  it('says a mate-in-one try that is not even check', () => {
    expect(whyWrong('6k1/8/8/8/8/8/8/R3K3 w - - 0 1', 'a1a2', 'mateInOne')).toEqual({ kind: 'notCheck' });
  });
  it('says check but not mate', () => {
    expect(whyWrong('6k1/8/8/8/8/8/8/R3K3 w - - 0 1', 'a1a8', 'mateInOne')).toEqual({ kind: 'checkNotMate' });
  });
  it('says a capture goal that takes nothing', () => {
    expect(whyWrong('4k3/8/8/3p4/4P3/8/8/4K3 w - - 0 1', 'e4e5', 'capture')).toEqual({ kind: 'noCapture' });
  });
  it('says the moved piece can be taken', () => {
    expect(whyWrong('4k3/8/6p1/8/8/8/8/4K2R w - - 0 1', 'h1h5', 'specific')).toEqual({ kind: 'hanging', piece: 'r', attacker: 'p', square: 'h5' });
  });
  it('has nothing to say about a quiet safe move', () => {
    expect(whyWrong('4k3/8/8/8/8/8/8/4K2R w - - 0 1', 'h1h2', 'specific')).toBeNull();
  });
});
