import { afterEach, describe, expect, it } from 'vitest';
import { isMine, setMine } from '../../src/games/savedNames';

describe('whose games may count as your mistakes', () => {
  afterEach(() => localStorage.clear());
  it('only usernames you have said are yours, on that site', () => {
    expect(isMine('chesscom', 'ChessFan')).toBe(false);
    setMine('chesscom', ' ChessFan ');
    expect(isMine('chesscom', 'chessfan')).toBe(true);
    expect(isMine('lichess', 'ChessFan')).toBe(false);
    expect(isMine('chesscom', 'RookFan')).toBe(false);
  });
});
