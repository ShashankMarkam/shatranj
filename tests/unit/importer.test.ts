import { afterEach, describe, expect, it, vi } from 'vitest';
import { ALL_GAMES, fetchGames, parseGame, pickGames, parseGames, splitPgn, validUser } from '../../src/games/importer';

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

describe('every Chess.com game', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('reads all months, not only the latest, and replays a game only when asked', async () => {
    const months = ['2020/01', '2023/06', '2026/12'];
    const month = (m: string) => Array.from({ length: 15 }, (_, i) => G1.replace('[Result', `[Link "${m}-${i}"]\n[Result`)).join('\n\n');
    vi.stubGlobal('fetch', async (url: string) => (url.endsWith('archives')
      ? Response.json({ archives: months.map((m) => `x/${m}`) })
      : new Response(month(url.slice(2, 9)))));
    const sizes: number[] = [];
    const all = await fetchGames('chesscom', 'Bob', (some) => sizes.push(some.length));
    expect(all).toHaveLength(45);
    expect(sizes).toEqual([15, 30, 45]);
    expect(all[0].id).toBe('2026/12-14');
    expect(all[44].id).toBe('2020/01-0');
    expect(all[44]).toMatchObject({ you: 'b', turns: 3, result: '0-1' });
    expect(all[44].moves).toHaveLength(6);
  });
});

describe('searching the list', () => {
  const make = (black: string, tc: string, result: string, moves: string) =>
    parseGame(`[White "Me"]\n[Black "${black}"]\n[TimeControl "${tc}"]\n[Result "${result}"]\n\n${moves} ${result}`, 'me')!;
  const games = [
    make('Anna', '180+2', '1-0', '1. e4 e5 2. Nf3 Nc6'),
    make('Boris', '1/259200', '0-1', '1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6'),
    make('Carl', '1800', '1/2-1/2', '1. d4 d5 2. c4 c6'),
  ];
  const names = (p: Partial<typeof ALL_GAMES>) => pickGames(games, 'chesscom', { ...ALL_GAMES, ...p }).map((g) => g.black);
  it('filters by name, type, result and colour, and sorts', () => {
    expect(names({ q: ' bor ' })).toEqual(['Boris']);
    expect(names({ type: 'blitz' })).toEqual(['Anna']);
    expect(names({ type: 'daily' })).toEqual(['Boris']);
    expect(names({ type: 'rapid' })).toEqual(['Carl']);
    expect(names({ result: 'won' })).toEqual(['Anna']);
    expect(names({ side: 'b' })).toEqual([]);
    expect(names({ sort: 'oldest' })).toEqual(['Carl', 'Boris', 'Anna']);
    expect(names({ sort: 'longest' })[0]).toBe('Boris');
  });
});

describe('every Lichess game', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('reads the whole download as it arrives, even when it is cut anywhere', async () => {
    const one = (i: number) => `[Event "rated blitz game"]\n[Site "https://lichess.org/g${i}"]\n[White "Me"]\n[Black "x${i}"]\n[Result "1-0"]\n[TimeControl "300+3"]\n\n1. e4 e5 2. Nf3 Nc6 1-0\n\n\n`;
    const bytes = new TextEncoder().encode(Array.from({ length: 45 }, (_, i) => one(i)).join(''));
    vi.stubGlobal('fetch', async (url: string) => {
      expect(url).not.toContain('max=');
      return new Response(new ReadableStream({ start(c) { for (let i = 0; i < bytes.length; i += 97) c.enqueue(bytes.slice(i, i + 97)); c.close(); } }));
    });
    const sizes: number[] = [];
    const all = await fetchGames('lichess', 'me', (some) => sizes.push(some.length));
    expect(all.map((g) => g.id)).toEqual(Array.from({ length: 45 }, (_, i) => `https://lichess.org/g${i}`));
    expect(sizes.at(-1)).toBe(45);
    expect(sizes.length).toBeGreaterThan(1);
    expect(pickGames(all, 'lichess', { ...ALL_GAMES, type: 'blitz' })).toHaveLength(45); // 300+3 is seven minutes
    expect(all[44].moves).toHaveLength(4);
  });
});

describe('a shaky connection', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });
  const pgn = (id: string) => `[Link "${id}"]\n[White "Bob"]\n[Black "Al"]\n[Result "1-0"]\n\n1. e4 e5 2. Nf3 Nc6 1-0`;
  const stub = (bad: (url: string, tries: number) => boolean) => {
    const seen: Record<string, number> = {};
    vi.stubGlobal('fetch', async (url: string) => {
      seen[url] = (seen[url] ?? 0) + 1;
      if (bad(url, seen[url])) throw new TypeError('Failed to fetch');
      return url.endsWith('archives') ? Response.json({ archives: ['m/1', 'm/2', 'm/3'] }) : new Response(pgn(url));
    });
  };
  const run = async () => {
    vi.useFakeTimers();
    let last: string[] = [];
    const done = fetchGames('chesscom', 'Bob', (some) => { last = some.map((g) => g.id); }).then(() => '', (e: Error) => e.message);
    await vi.runAllTimersAsync();
    return { error: await done, last };
  };
  it('tries a failed download again', async () => {
    stub((url, tries) => url === 'm/2/pgn' && tries < 3);
    expect(await run()).toEqual({ error: '', last: ['m/3/pgn', 'm/2/pgn', 'm/1/pgn'] });
  });
  it('keeps the other months when one never loads, and says so', async () => {
    stub((url) => url === 'm/2/pgn');
    expect(await run()).toEqual({ error: 'partial', last: ['m/3/pgn', 'm/1/pgn'] });
  });
  it('reports a network error when nothing loads', async () => {
    stub(() => true);
    expect(await run()).toEqual({ error: 'network', last: [] });
  });
});

describe('a request that never answers', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });
  it('is cut off and reported, not left spinning', async () => {
    vi.useFakeTimers();
    let asked = 0;
    vi.stubGlobal('fetch', (_: string, o: { signal: AbortSignal }) => new Promise((_done, fail) => { asked++; o.signal.addEventListener('abort', () => fail(new Error('aborted'))); }));
    const done = fetchGames('chesscom', 'Bob').then(() => '', (e: Error) => e.message);
    await vi.runAllTimersAsync();
    expect(await done).toBe('network');
    expect(asked).toBe(3);
  });
});
