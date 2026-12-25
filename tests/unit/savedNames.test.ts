import { beforeEach, describe, expect, it, vi } from 'vitest';
import { removeName, saveName, savedNames } from '../../src/games/savedNames';
import { isAppKey } from '../../src/progress/reset';

describe('saved usernames', () => {
  const store = new Map<string, string>();
  beforeEach(() => {
    store.clear();
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) });
  });

  it('keeps the newest five per site, once each', () => {
    for (const n of ['a', 'b', 'c', 'd', 'e', 'f', 'C ']) saveName('chesscom', n);
    expect(savedNames('chesscom')).toEqual(['C', 'f', 'e', 'd', 'b']);
    expect(savedNames('lichess')).toEqual([]);
  });

  it('removes one, and Reset clears the rest', () => {
    saveName('lichess', 'Sam');
    saveName('lichess', 'Ana');
    expect(removeName('lichess', 'sam')).toEqual(['Ana']);
    expect([...store.keys()].every(isAppKey)).toBe(true);
  });

  it('survives broken storage', () => {
    store.set('shatranj-import-names', 'not json');
    expect(savedNames('lichess')).toEqual([]);
  });
});
