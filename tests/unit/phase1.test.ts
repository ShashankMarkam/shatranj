import { describe, expect, it } from 'vitest';
import { expected, nextRating, startRating, START_RATING } from '../../src/puzzles/rating';
import { moveKind } from '../../src/chess/moves';
import { finalBoard, outcomeOf } from '../../src/games/store';
import { BOARD_THEMES } from '../../src/prefs/prefs';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

describe('puzzle rating', () => {
  it('is an even bet against an equal puzzle', () => expect(expected(1200, 1200)).toBeCloseTo(0.5));
  it('rises more for a hard puzzle than an easy one', () => {
    expect(nextRating(1200, 1600, true, 40).delta).toBeGreaterThan(nextRating(1200, 800, true, 40).delta);
  });
  it('drops when a puzzle is missed, and moves faster at first', () => {
    const early = nextRating(1000, 1000, false, 0);
    const late = nextRating(1000, 1000, false, 100);
    expect(early.delta).toBe(-20);
    expect(late.delta).toBe(-10);
    expect(late.rating).toBe(990);
  });
  it('never falls below 100', () => expect(nextRating(105, 100, false, 0).rating).toBe(100));
  it('starts from the placement level, or 1000 with none', () => {
    expect(startRating(null)).toBe(START_RATING);
    expect(startRating(3)).toBeGreaterThan(startRating(2));
  });
});

describe('move sounds', () => {
  it('names what a single move did, and nothing for a jump', () => {
    expect(moveKind(START, 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1')).toBe('move');
    expect(moveKind('rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 2', 'rnbqkbnr/ppp1pppp/8/3P4/8/8/PPPP1PPP/RNBQKBNR b KQkq - 0 2')).toBe('capture');
    expect(moveKind('rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq - 0 2', 'rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3')).toBe('end');
    expect(moveKind(START, '8/8/8/8/8/8/8/K6k w - - 0 1')).toBeNull();
  });
});

describe('game history', () => {
  it('reads the result from the player\'s side', () => {
    expect(outcomeOf({ you: 'w', result: '1-0' })).toBe('won');
    expect(outcomeOf({ you: 'b', result: '1-0' })).toBe('lost');
    expect(outcomeOf({ you: 'b', result: '0-1' })).toBe('won');
    expect(outcomeOf({ you: 'w', result: '1/2-1/2' })).toBe('drew');
  });
  it('draws the final position for the thumbnail', () => {
    expect(finalBoard([])).toBe('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR');
    expect(finalBoard(['e2e4', 'e7e5'])).toBe('rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR');
  });
});

describe('board themes', () => {
  it('each theme has two distinct colours and none is a green board', () => {
    for (const b of BOARD_THEMES) {
      expect(b.light).not.toBe(b.dark);
      const [r, g, bl] = [1, 3, 5].map((i) => parseInt(b.dark.slice(i, i + 2), 16));
      expect(g > r + 25 && g > bl + 25).toBe(false);
    }
  });
});
