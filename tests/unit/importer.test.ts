import { describe, expect, it } from 'vitest';
import { parseGame, parseGames, splitPgn, validUser } from '../../src/games/importer';

const G1 = `[Event "Live Chess"]
[Site "Chess.com"]
[Date "2026.12.21"]
[White "Alice"]
[Black "Bob"]
[Result "0-1"]
[WhiteElo "1200"]
[BlackElo "1250"]

1. e4 {[%clk 0:10:00]} e5 2. Nf3 Nc6 3. Bc4 Nf6 0-1`;
const G2 = G1.replace('"Alice"', '"Carol"').replace('Chess.com', 'https://lichess.org/abc');

describe('importer', () => {
  it('splits many games and parses one', () => {
    expect(splitPgn(`${G1}\n\n${G2}`)).toHaveLength(2);
    const g = parseGame(G1, 'bob')!;
    expect(g.moves.slice(0, 3)).toEqual(['e2e4', 'e7e5', 'g1f3']);
    expect(g.you).toBe('b');
    expect(g.result).toBe('0-1');
    expect(g.blackElo).toBe(1250);
    expect(g.date).toBe('2026-12-21');
  });
  it('has no side when the name matches neither player', () => {
    expect(parseGame(G1, 'zed')!.you).toBeNull();
  });
  it('skips variants, set-up positions, short games and junk', () => {
    expect(parseGame(G1.replace('[Result', '[Variant "Chess960"]\n[Result'))).toBeNull();
    expect(parseGame('[Event "x"]\n\n1. e4 e5 *')).toBeNull();
    expect(parseGame('not a game')).toBeNull();
    expect(parseGames(`${G1}\n\n[Event "x"]\n\n1. e4 e5 *`)).toHaveLength(1);
  });
  it('accepts plain user names only', () => {
    expect(validUser('DrNykterstein')).toBe(true);
    expect(validUser('a')).toBe(false);
    expect(validUser('bad name!')).toBe(false);
    expect(validUser('../x')).toBe(false);
  });
});
