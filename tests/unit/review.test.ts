import { describe, expect, it } from 'vitest';
import { gradeCard, lineOf, unitOfLesson, type ReviewCard } from '../../src/review/queue';
import type { Exercise } from '../../src/chess/exercise/types';

const card: ReviewCard = { id: 'x', fen: 'f', line: ['e2e4'], unitId: 'L1-U05', box: 2, due: '2026-12-14', reps: 1, lapses: 0, added: '2026-12-01' };

describe('review queue', () => {
  it('moves a clean card up a box and spaces it out', () => {
    const g = gradeCard(card, 0, '2026-12-14');
    expect(g.box).toBe(3);
    expect(g.due).toBe('2026-12-21');
  });
  it('brings a slipped card back tomorrow and a failed one back today', () => {
    expect(gradeCard(card, 1, '2026-12-14')).toMatchObject({ box: 2, due: '2026-12-15', lapses: 1 });
    expect(gradeCard(card, 3, '2026-12-14')).toMatchObject({ box: 0, due: '2026-12-14', lapses: 1 });
  });
  it('finds the answer line of each exercise kind', () => {
    const base = { id: 'a', fen: 'f', promptKey: 'p', explainKey: 'e' };
    expect(lineOf({ ...base, type: 'makeMove', goal: 'specific', correct: ['a1a8'] } as Exercise)).toEqual(['a1a8']);
    expect(lineOf({ ...base, type: 'puzzle', line: ['a', 'b', 'c'] } as unknown as Exercise)).toEqual(['a', 'b', 'c']);
    expect(lineOf({ ...base, type: 'whichIsBetter', options: [{ move: 'x', reasonKey: 'r' }, { move: 'y', reasonKey: 'r' }], correctIndex: 1 } as Exercise)).toEqual(['y']);
    expect(lineOf({ ...base, type: 'tapSquare', kind: 'custom', targets: [] } as Exercise)).toBeNull();
  });
  it('names the unit from a lesson id', () => { expect(unitOfLesson('L2-U03-04')).toBe('L2-U03'); });
});
