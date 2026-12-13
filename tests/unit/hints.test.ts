import { describe, expect, it } from 'vitest';
import { hintStages } from '../../src/chess/hints';
import type { Exercise } from '../../src/chess/exercise/types';

const base = { id: 'x', fen: '6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', promptKey: 'p', explainKey: 'e' };

describe('hintStages', () => {
  it('goes from the idea to the piece to the square for a make-a-move exercise', () => {
    const ex: Exercise = { ...base, type: 'makeMove', goal: 'mateInOne', correct: ['a1a8'], hintKey: 'h' };
    expect(hintStages(ex)).toEqual([{ key: 'h' }, { key: 'hint.piece', params: { piece: 'r', from: 'a1' } }, { key: 'hint.square', params: { to: 'a8' } }]);
  });
  it('gives only the lesson idea for a puzzle, whose first move would go stale', () => {
    const ex: Exercise = { ...base, type: 'puzzle', line: ['a1a8'], hintKey: 'h' };
    expect(hintStages(ex)).toEqual([{ key: 'h' }]);
  });
});
