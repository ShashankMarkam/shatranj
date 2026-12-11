import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { Chess } from 'chess.js';
import { levelAfterSix, pickSix, SIX, type PlacementPool } from '../../src/placement/sixPuzzleCheck';
import { nextLevel, pickAt, resultLevel, runStaircase, START_LEVEL } from '../../src/placement/tenPuzzleTest';
import { puzzleLevelOf } from '../../src/puzzles/levels';
import type { PuzzleItem } from '../../src/puzzles/store';

const item = (id: string, rating = 1000): PuzzleItem => ({ id, fen: '', solution: ['a1a2'], rating, themes: [], popularity: 90, nbPlays: 500, gameUrl: '' });
const pool: PlacementPool = Object.fromEntries(Array.from({ length: 10 }, (_, i) => [i + 1, Array.from({ length: 8 }, (_, j) => item(`L${i + 1}-${j}`))]));

describe('six-puzzle check', () => {
  it('picks 6 distinct puzzles from the mapped level', () => {
    const six = pickSix(pool, 4);
    expect(six).toHaveLength(SIX);
    expect(new Set(six.map((p) => p.id)).size).toBe(6);
    expect(six.every((p) => p.id.startsWith('L4-'))).toBe(true);
  });
  it('skips duplicate ids in the pool', () => {
    const dup: PlacementPool = { 5: [item('x'), item('x'), item('a'), item('b'), item('c'), item('d'), item('e')] };
    expect(pickSix(dup, 5).map((p) => p.id)).toEqual(['x', 'a', 'b', 'c', 'd', 'e']);
  });
  it.each([[6, 0], [5, 0], [4, 1], [3, 1], [2, 2], [0, 2]])('%i right drops %i level(s)', (right, drop) => {
    expect(levelAfterSix(7, right)).toBe(7 - drop);
  });
  it('never goes below level 1', () => {
    expect(levelAfterSix(2, 0)).toBe(1);
    expect(levelAfterSix(1, 1)).toBe(1);
  });
});

describe('ten-puzzle test', () => {
  it('right goes up, wrong goes down, clamped to 1-10', () => {
    expect(nextLevel(3, true)).toBe(4);
    expect(nextLevel(3, false)).toBe(2);
    expect(nextLevel(10, true)).toBe(10);
    expect(nextLevel(1, false)).toBe(1);
  });
  it('all right ends at 6 or above', () => {
    expect(resultLevel(runStaircase(Array(10).fill(true)))).toBeGreaterThanOrEqual(6);
  });
  it('all wrong ends at 1', () => {
    expect(resultLevel(runStaircase(Array(10).fill(false)))).toBe(1);
  });
  it('alternating ends at about 3', () => {
    const r = resultLevel(runStaircase([true, false, true, false, true, false, true, false, true, false]));
    expect(r).toBe(3);
  });
  it('starts at level 3 and uses the last 4 answers', () => {
    expect(START_LEVEL).toBe(3);
    expect(runStaircase([true])[0]).toBe(3);
    expect(resultLevel([1, 1, 1, 8, 8, 8, 8])).toBe(8);
    expect(resultLevel([5, 6])).toBe(5);
    expect(resultLevel([])).toBe(1);
  });
  it('pickAt avoids used puzzles and falls back to a nearby level', () => {
    const used = new Set(pool[3].map((p) => p.id));
    expect(pickAt(pool, 3, used)?.id).toBe('L2-0');
    expect(pickAt(pool, 3, new Set())?.id).toBe('L3-0');
    expect(pickAt({}, 3, new Set())).toBeNull();
  });
});

const file = 'public/puzzles/placement.json';
describe.skipIf(!fs.existsSync(file))('placement.json', () => {
  const data: Record<string, PuzzleItem[]> = JSON.parse(fs.readFileSync(file, 'utf8'));
  it('has 60 distinct puzzles for each of the 10 levels, in the level band', () => {
    for (let l = 1; l <= 10; l++) {
      const list = data[l];
      expect(list.length, `level ${l}`).toBe(60);
      expect(new Set(list.map((p) => p.id)).size).toBe(60);
      for (const p of list) expect(puzzleLevelOf(p.rating), `${p.id}`).toBe(l);
    }
  });
  it('every puzzle replays legally and ends on the player move', () => {
    for (const list of Object.values(data)) {
      for (const p of list) {
        const c = new Chess(p.fen);
        expect(p.solution.length % 2).toBe(1);
        for (const m of p.solution) expect(c.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] }), `${p.id} ${m}`).toBeTruthy();
      }
    }
  });
});
