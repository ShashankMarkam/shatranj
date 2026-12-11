import { describe, expect, it } from 'vitest';
import {
  checkMakeMove,
  checkPuzzleMove,
  checkTapSquare,
  checkWhichIsBetter,
  puzzleDone,
} from '../../src/chess/exercise/checkAnswer';
import { fenAfter, legalTargets, needsPromotion, sanOf } from '../../src/chess/moves';

describe('checkTapSquare', () => {
  const ex = { targets: ['b3', 'c2'] };
  it('is right when the tapped set equals targets, in any order', () => {
    expect(checkTapSquare(ex, ['c2', 'b3']).correct).toBe(true);
  });
  it('reports missing squares', () => {
    const v = checkTapSquare(ex, ['b3']);
    expect(v.correct).toBe(false);
    expect(v.missing).toEqual(['c2']);
    expect(v.right).toEqual(['b3']);
  });
  it('reports extra squares', () => {
    const v = checkTapSquare(ex, ['b3', 'c2', 'd4']);
    expect(v.correct).toBe(false);
    expect(v.extra).toEqual(['d4']);
  });
  it('an empty selection is wrong', () => {
    expect(checkTapSquare(ex, []).correct).toBe(false);
  });
});

describe('checkMakeMove', () => {
  const mate = { fen: '7k/8/6K1/8/8/8/8/Q7 w - - 0 1', correct: ['a1a8', 'a1g7'] };
  it('accepts every listed move', () => {
    expect(checkMakeMove(mate, 'a1a8')).toBe('right');
    expect(checkMakeMove(mate, 'a1g7')).toBe('right');
  });
  it('a legal but unlisted move is wrong', () => {
    expect(checkMakeMove(mate, 'a1a2')).toBe('wrong');
  });
  it('an illegal move is not a try', () => {
    expect(checkMakeMove(mate, 'a1b3')).toBe('illegal');
    expect(checkMakeMove(mate, 'nonsense')).toBe('illegal');
  });
  it('handles promotion moves', () => {
    const ex = { fen: '4k3/P7/8/8/8/8/8/4K3 w - - 0 1', correct: ['a7a8q'] };
    expect(checkMakeMove(ex, 'a7a8q')).toBe('right');
    expect(checkMakeMove(ex, 'a7a8n')).toBe('wrong');
    expect(checkMakeMove(ex, 'a7a8')).toBe('illegal'); // a promotion needs a piece
  });
});

describe('checkPuzzleMove', () => {
  const fen = 'r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1';
  const ex = { line: ['b5c7', 'e8d7', 'c7a8'] };
  it('accepts the scripted first move', () => {
    expect(checkPuzzleMove(ex, 0, fen, 'b5c7')).toBe('right');
    expect(puzzleDone(ex, 0)).toBe(false);
  });
  it('a different legal move is wrong', () => {
    expect(checkPuzzleMove(ex, 0, fen, 'b5d6')).toBe('wrong');
  });
  it('an illegal move is not a try', () => {
    expect(checkPuzzleMove(ex, 0, fen, 'b5b6')).toBe('illegal');
  });
  it('checks the last ply and finishes', () => {
    const after = fenAfter(fenAfter(fen, 'b5c7')!, 'e8d7')!;
    expect(checkPuzzleMove(ex, 2, after, 'c7a8')).toBe('right');
    expect(puzzleDone(ex, 2)).toBe(true);
  });
  it('acceptAltMates accepts any mate on the last ply', () => {
    // White: Kg6, Qa1 vs Kh8; line says Qa8 but Qg7 also mates.
    const mateFen = '7k/8/6K1/8/8/8/8/Q7 w - - 0 1';
    expect(checkPuzzleMove({ line: ['a1a8'], acceptAltMates: true }, 0, mateFen, 'a1g7')).toBe('right');
    expect(checkPuzzleMove({ line: ['a1a8'] }, 0, mateFen, 'a1g7')).toBe('wrong');
  });
});

describe('checkWhichIsBetter', () => {
  it('compares the chosen index', () => {
    expect(checkWhichIsBetter({ correctIndex: 0 }, 0)).toBe(true);
    expect(checkWhichIsBetter({ correctIndex: 0 }, 1)).toBe(false);
  });
});

describe('move helpers', () => {
  it('legal targets of a centre knight', () => {
    expect(legalTargets('4k3/8/8/8/3N4/8/8/4K3 w - - 0 1', 'd4').sort()).toEqual(
      ['b3', 'b5', 'c2', 'c6', 'e2', 'e6', 'f3', 'f5'],
    );
  });
  it('detects promotion moves', () => {
    expect(needsPromotion('4k3/P7/8/8/8/8/8/4K3 w - - 0 1', 'a7', 'a8')).toBe(true);
    expect(needsPromotion('4k3/P7/8/8/8/8/8/4K3 w - - 0 1', 'e1', 'e2')).toBe(false);
  });
  it('gives SAN', () => {
    expect(sanOf('r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1', 'b5c7')).toBe('Nc7+');
  });
});
