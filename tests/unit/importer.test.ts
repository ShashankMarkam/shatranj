import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Keep } from '../../src/games/importStore';
import type { ImportRow } from '../../src/progress/db';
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
      ? Response.json({ archives: months.map((m) => `https://api.chess.com/pub/player/bob/games/${m}`) })
      : new Response(month(url.split("/").slice(-3,-1).join("/")))));
    const sizes: number[] = [];
    const all = await fetchGames('chesscom', 'Bob', (some) => sizes.push(some.length));
    expect(all).toHaveLength(45);
    expect(sizes).toEqual([15, 30, 45]);
    expect(all[0].id).toBe('2026/12-14');
    expect(all[44].id).toBe('2020/01-0');
    expect(all[44]).toMatchObject({ you: 'b', turns: 3, result: '0-1' });
    expect(all[44].moves).toHaveLength(6);
  });
  it('puts the newest game first, in whatever order the file has them', async () => {
    const at = (day: string, time: string) => `[Event "E"]\n[White "Bob"]\n[Black "Al"]\n[Result "1-0"]\n[UTCDate "2026.12.${day}"]\n[UTCTime "${time}"]\n[Link "${day} ${time}"]\n\n1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 1-0`;
    vi.stubGlobal('fetch', async (url: string) => (url.endsWith('archives')
      ? Response.json({ archives: ['https://api.chess.com/pub/player/bob/games/2026/12'] })
      : new Response([at('03', '10:00:00'), at('21', '09:00:00'), at('21', '18:30:00'), at('01', '10:00:00')].join('\n\n'))));
    expect((await fetchGames('chesscom', 'Bob')).map((g) => g.id)).toEqual(['21 18:30:00', '21 09:00:00', '03 10:00:00', '01 10:00:00']);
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
      return url.endsWith('archives') ? Response.json({ archives: ['https://api.chess.com/pub/player/bob/games/2026/01', 'https://api.chess.com/pub/player/bob/games/2026/02', 'https://api.chess.com/pub/player/bob/games/2026/03'] }) : new Response(pgn(url));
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
    stub((url, tries) => url === 'https://api.chess.com/pub/player/bob/games/2026/02/pgn' && tries < 3);
    expect(await run()).toEqual({ error: '', last: ['https://api.chess.com/pub/player/bob/games/2026/03/pgn', 'https://api.chess.com/pub/player/bob/games/2026/02/pgn', 'https://api.chess.com/pub/player/bob/games/2026/01/pgn'] });
  });
  it('keeps the other months when one never loads, and says so', async () => {
    stub((url) => url === 'https://api.chess.com/pub/player/bob/games/2026/02/pgn');
    expect(await run()).toEqual({ error: 'partial', last: ['https://api.chess.com/pub/player/bob/games/2026/03/pgn', 'https://api.chess.com/pub/player/bob/games/2026/01/pgn'] });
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

describe('games kept from last time', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });
  const memory = () => { const rows = new Map<string, ImportRow>(); const keep: Keep = { parts: async (who) => [...rows.values()].filter((r) => r.who === who), put: async (r) => rows.set(r.key, structuredClone(r)) }; return { rows, keep }; };

  it('never asks for a closed Chess.com month again, but always for the current one', async () => {
    vi.useFakeTimers({ now: new Date('2026-12-26T10:00:00Z'), toFake: ['Date'] });
    const asked: string[] = [];
    let december = 1;
    const game = (id: string) => `[Event "Live"]\n[Link "${id}"]\n[CurrentPosition "x"]\n[White "Bob"]\n[Black "Al"]\n[Result "1-0"]\n\n1. e4 {[%clk 0:09:59]} 1... e5 {[%clk 0:09:58]} 2. Nf3 {good} 2... Nc6 1-0`;
    vi.stubGlobal('fetch', async (url: string) => {
      asked.push(url);
      if (url.endsWith('archives')) return Response.json({ archives: ['https://api.chess.com/pub/player/bob/games/2026/10', 'https://api.chess.com/pub/player/bob/games/2026/11', 'https://api.chess.com/pub/player/bob/games/2026/12'] });
      return new Response(url.includes('/12/') ? Array.from({ length: december }, (_, i) => game(`dec${i}`)).join('\n\n') : game(url.split("/").slice(-3,-1).join("/")));
    });
    const { rows, keep } = memory();
    expect((await fetchGames('chesscom', 'Bob', undefined, undefined, keep)).map((g) => g.id)).toEqual(['dec0', '2026/11', '2026/10']);
    expect(rows.get('chesscom:bob/2026/11')!.pgn).toBe('[Event "Live"]\n[Link "2026/11"]\n[White "Bob"]\n[Black "Al"]\n[Result "1-0"]\n\n1. e4 e5 2. Nf3 Nc6 1-0');
    asked.length = 0;
    december = 2;
    const heard: number[] = [];
    const again = await fetchGames('chesscom', 'bob ', (g) => heard.push(g.length), undefined, keep);
    expect(asked.map((u) => u.split('/').slice(-3).join('/'))).toEqual(['bob/games/archives', '2026/12/pgn']);
    expect(heard.slice(0, 2)).toEqual([1, 3]); // the newest month at once, then all that was kept, before anything is downloaded
    expect(again.map((g) => g.id)).toEqual(['dec1', 'dec0', '2026/11', '2026/10']);
    expect(again[2].moves).toHaveLength(4);
  });

  it('goes on with a broken Lichess download where it stopped, then asks only for new games', async () => {
    const t0 = Date.parse('2026-01-01T00:00:00Z');
    const one = (i: number) => { const d = new Date(t0 + i * 60_000).toISOString(); return `[Event "rated"]\n[Site "https://lichess.org/g${i}"]\n[UTCDate "${d.slice(0, 10).replaceAll('-', '.')}"]\n[UTCTime "${d.slice(11, 19)}"]\n[White "Me"]\n[Black "x"]\n[Result "1-0"]\n\n1. e4 e5 2. Nf3 Nc6 1-0\n\n\n`; };
    let newest = 500, breakAt = 0;
    const asked: string[] = [];
    vi.stubGlobal('fetch', async (url: string) => {
      const q = new URL(url).searchParams, since = Number(q.get('since') ?? 0), until = Number(q.get('until') ?? Infinity);
      asked.push(`${q.has('since') ? 'since' : ''}${q.has('until') ? 'until' : ''}` || 'all');
      const ids = Array.from({ length: newest }, (_, k) => newest - 1 - k).filter((i) => t0 + i * 60_000 >= since && t0 + i * 60_000 <= until);
      const text = new TextEncoder();
      return new Response(new ReadableStream({ async start(c) { for (const [k, i] of ids.entries()) { if (breakAt && k === breakAt) { await new Promise((r) => setTimeout(r)); c.error(new TypeError('cut')); return; } c.enqueue(text.encode(one(i))); if (k % 40 === 0) await new Promise((r) => setTimeout(r)); } c.close(); } }));
    });
    const { keep } = memory();
    breakAt = 330;
    let last: string[] = [];
    await expect(fetchGames('lichess', 'Me', (g) => { last = g.map((x) => x.id); }, undefined, keep)).rejects.toThrow('partial');
    expect(last.length).toBeGreaterThan(300);
    breakAt = 0;
    newest = 503; // three more games since then
    const all = await fetchGames('lichess', 'Me', undefined, undefined, keep);
    expect(asked).toEqual(['all', 'since', 'until']);
    expect(all.map((g) => g.id)).toEqual(Array.from({ length: 503 }, (_, k) => `https://lichess.org/g${502 - k}`));
    asked.length = 0;
    newest = 504;
    const more = await fetchGames('lichess', 'Me', undefined, undefined, keep);
    expect(asked).toEqual(['since']);
    expect(more).toHaveLength(504);
    expect(new Set(more.map((g) => g.id)).size).toBe(504);
  });

  it('shows the kept games when the site cannot be reached', async () => {
    vi.useFakeTimers();
    const { keep } = memory();
    await keep.put({ key: 'chesscom:bob/2026/11', who: 'chesscom:bob', at: '2026-12-20T00:00:00Z', pgn: '[Link "a"]\n[White "Bob"]\n[Black "Al"]\n[Result "1-0"]\n\n1. e4 e5 2. Nf3 Nc6 1-0' });
    vi.stubGlobal('fetch', async () => { throw new TypeError('offline'); });
    let seen = 0;
    const done = fetchGames('chesscom', 'Bob', (g) => { seen = g.length; }, undefined, keep).then(() => '', (e: Error) => e.message);
    await vi.runAllTimersAsync();
    expect([await done, seen]).toEqual(['partial', 1]);
  });
});
