import { describe, expect, it } from 'vitest';
import { comboBonus, loadBest, runOrder, saveBest } from '../../src/puzzles/modes';
import type { PuzzleItem } from '../../src/puzzles/store';

const item = (id: string, rating: number): PuzzleItem => ({ id, fen: '', solution: [], rating, themes: [], popularity: 0, nbPlays: 0, gameUrl: '' });

describe('puzzle modes', () => {
  it('gives extra time at the combo steps only', () => {
    expect([4, 5, 6, 12, 20, 30, 31, 40, 50].map(comboBonus)).toEqual([0, 3, 0, 5, 7, 10, 0, 10, 10]);
  });
  it('starts about 300 below the rating, goes up, then wraps to the easy ones', () => {
    const pool = { 1: [item('a', 400), item('b', 700), item('c', 1000)], 2: [item('d', 1300), item('e', 1600)] };
    const order = runOrder(pool, 1100, () => 0.999);
    expect(order.map((p) => p.id).sort()).toEqual(['a', 'b', 'c', 'd', 'e']);
    expect(order[0].rating).toBeGreaterThanOrEqual(800);
    expect(order[order.length - 1].id).toBe('b');
  });
  it('keeps only a better best score', () => {
    localStorage.clear();
    expect(saveBest('storm', 12)).toBe(true);
    expect(saveBest('storm', 9)).toBe(false);
    expect(loadBest()).toEqual({ storm: 12, streak: 0, rush: 0, survival: 0 });
  });
});
