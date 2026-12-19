import { describe, expect, it } from 'vitest';
import { isDark, randomSquare } from '../../src/train/vision';
import { lineIsRight, lineSan, pickCalc, readLine } from '../../src/train/calc';
import { buildSet, fmtMs, targetMs } from '../../src/train/woodpecker';
import { slowestPair, youTimes } from '../../src/train/clockTimes';
import type { PuzzleItem } from '../../src/puzzles/store';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const puz = (id: string, rating: number, solution = ['e2e4', 'e7e5', 'g1f3']): PuzzleItem => ({ id, fen: START, solution, rating, themes: [], popularity: 0, nbPlays: 0, gameUrl: '' });

describe('board vision', () => {
  it('a1 is dark and h1 is light', () => {
    expect(isDark('a1')).toBe(true);
    expect(isDark('h1')).toBe(false);
    expect(isDark('e4')).toBe(false);
    expect(isDark('d4')).toBe(true);
  });
  it('never asks the same square twice in a row', () => {
    for (let i = 0; i < 200; i++) expect(randomSquare('e4')).not.toBe('e4');
  });
});

describe('calculation trainer', () => {
  it('reads a typed line, with or without move numbers', () => {
    expect(readLine(START, 'e4 e5 Nf3')).toEqual(['e2e4', 'e7e5', 'g1f3']);
    expect(readLine(START, '1. e4 e5 2. Nf3')).toEqual(['e2e4', 'e7e5', 'g1f3']);
  });
  it('stops at the first move that is not legal', () => {
    expect(readLine(START, 'e4 e5 Qh8 Nf3')).toEqual(['e2e4', 'e7e5']);
  });
  it('accepts only the real line', () => {
    const sol = ['e2e4', 'e7e5', 'g1f3'];
    expect(lineIsRight(START, 'e4 e5 Nf3', sol)).toBe(true);
    expect(lineIsRight(START, 'e4 e5 Nc3', sol)).toBe(false);
    expect(lineIsRight(START, 'e4 d5', sol)).toBe(false);
  });
  it('shows the answer as SAN', () => {
    expect(lineSan(START, ['e2e4', 'e7e5', 'g1f3'])).toBe('e4 e5 Nf3');
  });
  it('picks a puzzle whose line is long enough', () => {
    const pool = { 1: [puz('a', 1000, ['e2e4', 'e7e5']), puz('b', 1000)] };
    expect(pickCalc(pool, 1000, () => 0)?.id).toBe('b');
  });
});

describe('woodpecker', () => {
  it('builds a fixed set, misses first, nearest to your rating', () => {
    const pool = { 1: Array.from({ length: 40 }, (_, i) => puz(`p${i}`, 800 + i * 20)) };
    const missed = [puz('m1', 1500), puz('m2', 1600)];
    const set = buildSet(pool, missed, 1000, 20);
    expect(set).toHaveLength(20);
    expect(set.map((p) => p.id)).toContain('m1');
    expect(new Set(set.map((p) => p.id)).size).toBe(20);
  });
  it('sets the next target to three quarters of the last cycle', () => {
    expect(targetMs([])).toBeNull();
    expect(targetMs([{ ms: 100000, solved: 20, at: '' }])).toBe(75000);
  });
  it('formats minutes and seconds', () => {
    expect(fmtMs(125000)).toBe('2:05');
  });
});

describe('clock trainer', () => {
  it('keeps only your own moves', () => {
    expect(youTimes([1, 2, 3, 4, 5], 'w')).toEqual([1, 3, 5]);
    expect(youTimes([1, 2, 3, 4, 5], 'b')).toEqual([2, 4]);
  });
  it('finds the two slowest moves in a row', () => {
    expect(slowestPair([3, 4, 120, 80, 2])).toEqual({ at: 2, seconds: 200 });
    expect(slowestPair([2, 3, 2])).toBeNull();
  });
});
