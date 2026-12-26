import { describe, expect, it } from 'vitest';
import { START } from '../../src/chess/parseInput';
import { cut, fromMoves, fromPgn, hasBranches, lineOf, play, promote, stemAt, toPgn, write } from '../../src/chess/tree';

const text = (pgn: string) => pgn.split('\n\n')[1].trim();
const ANNOTATED = `[Event "Paris"]
[White "Morphy \\"Paul\\""]
[Result "1-0"]

{An open game.} 1. e4 e5 2. Nf3! d6 {[%clk 0:03:00] Philidor.} (2... Nc6 3. Bb5 (3. Bc4 Bc5) 3... a6) (2... Nf6 $5) 3. d4 exd4 1-0

[Event "Another"]

1. c4 *`;

describe('the move tree', () => {
  it('keeps side lines, notes and marks from a PGN, and only its first game', () => {
    const t = fromPgn(ANNOTATED)!;
    expect(t.tags).toEqual({ Event: 'Paris', White: 'Morphy "Paul"', Result: '1-0' });
    expect(t.note).toBe('An open game.');
    expect(lineOf(t, []).twigs.map((x) => x.san)).toEqual(['e4', 'e5', 'Nf3', 'd6', 'd4', 'exd4']);
    expect(lineOf(t, [0, 0, 0, 1, 1]).twigs.map((x) => x.san)).toEqual(['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5']);
    expect(stemAt(t, [0, 0, 0, 0]).note).toBe('Philidor.');
    expect(lineOf(t, [0, 0, 0, 2]).twigs.map((x) => x.mark)).toEqual([undefined, undefined, '!', '!?']);
  });
  it('writes it back so that nothing is lost', () => {
    const t = fromPgn(ANNOTATED)!;
    expect(text(toPgn(t))).toBe('{An open game.} 1. e4 e5 2. Nf3 $1 d6 {Philidor.} (2... Nc6 3. Bb5 (3. Bc4 Bc5) 3... a6) (2... Nf6 $5) 3. d4 exd4 1-0');
    expect(fromPgn(toPgn(t))).toEqual(t);
    const odd = fromPgn('[FEN "4k3/8/8/8/8/8/4P3/4K3 b - - 0 40"]\n\n40... Kd7 41. e4 (41. e3 Ke6) 41... Kd6 *')!;
    expect(text(toPgn(odd))).toBe('40... Kd7 41. e4 (41. e3 Ke6) 41... Kd6 *');
    expect(fromPgn(toPgn(odd))).toEqual({ ...odd, tags: { Event: 'Shatranj', Result: '*' } });
  });
  it('plays along a known line or starts a side line, and leaves the old tree alone', () => {
    const t = fromMoves(START, ['e2e4', 'e7e5', 'g1f3']);
    expect(hasBranches(t)).toBe(false);
    expect(play(t, [0], 'e7e5', 'e5')).toEqual({ tree: t, path: [0, 0] });
    const side = play(t, [0], 'c7c5', 'c5');
    expect(side.path).toEqual([0, 1]);
    expect(t.next[0].next).toHaveLength(1);
    expect(hasBranches(side.tree)).toBe(true);
    const main = promote(side.tree, side.path);
    expect(lineOf(main, []).twigs.map((x) => x.san)).toEqual(['e4', 'c5']);
    expect(lineOf(main, [0, 1]).twigs.map((x) => x.san)).toEqual(['e4', 'e5', 'Nf3']);
    expect(cut(main, [0, 1])).toEqual(fromMoves(START, ['e2e4', 'c7c5']));
    expect(stemAt(write(t, [0], ' Best by test. '), [0]).note).toBe('Best by test.');
    expect(hasBranches(write(write(t, [0], 'x'), [0], ''))).toBe(false);
  });
  it('says no to what it cannot read', () => {
    for (const bad of ['hello world', '', '1. e4 e5 2. Ke4', '1. e4 )', '(1. e4)', '<html>']) expect(fromPgn(bad), bad).toBeNull();
  });
  it('reads castling written with noughts and promotions without an equals sign', () => {
    expect(lineOf(fromPgn('1. e4 e5 2. Nf3 Nf6 3. Bc4 Bc5 4. 0-0 0-0')!, []).twigs.at(-1)!.san).toBe('O-O');
    expect(lineOf(fromPgn('[FEN "k7/4P3/8/8/8/8/8/K7 w - - 0 1"]\n\n1. e8Q+')!, []).twigs[0].uci).toBe('e7e8q');
  });
});
