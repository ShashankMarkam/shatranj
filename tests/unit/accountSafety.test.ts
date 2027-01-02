import { afterEach, describe, expect, it, vi } from 'vitest';
import { makeSession, type D1Like } from '../../functions/_lib/auth';
import { onRequestDelete } from '../../functions/api/me';
import { fitToServer } from '../../src/sync/account';
import { EMPTY } from '../../src/sync/merge';
import { Game } from '../../worker/index';
import { applyMove, newGame, join, resign, type GameState } from '../../src/live/game';

afterEach(() => vi.restoreAllMocks());

describe('deleting an account', () => {
  it('removes the public record last, so a failed attempt can be repeated in full', async () => {
    const ran: string[] = [];
    const DB: D1Like = {
      prepare: (sql) => ({ bind: () => ({
        first: async <T,>() => ({ username: 'al', display_name: '', avatar: '', flair: '' }) as T,
        all: async <T,>() => ({ results: [] as T[] }),
        run: async () => { ran.push(sql); },
      }) }),
    };
    const origin = 'https://shatranj.test';
    const headers: Record<string, string> = { origin, cookie: `sh_session=${await makeSession('s', 'u1')}` };
    const request = { url: `${origin}/api/me`, headers: { get: (k: string) => headers[k.toLowerCase()] ?? null } } as unknown as Request;
    expect((await onRequestDelete({ request, env: { DB, SESSION_SECRET: 's' } })).status).toBe(200);
    expect(ran.filter(q => q.startsWith('DELETE FROM')).at(-1)).toBe('DELETE FROM players WHERE sub = ?');
  });
});

describe('a very long history', () => {
  it('is trimmed, oldest first, until the server accepts it', () => {
    const puzzleLog = Array.from({ length: 8000 }, (_, i) => ({ puzzleId: `p${i}`, at: `2026-01-01T00:00:${i}`, correct: true, ratingAfter: 1500, delta: 5, themes: ['fork', 'endgame', 'middlegame'] }));
    const out = fitToServer({ ...EMPTY, puzzleLog });
    expect(JSON.stringify(out).length).toBeLessThanOrEqual(900_000);
    expect(out.puzzleLog.length).toBeGreaterThan(3000);
    expect(out.puzzleLog[out.puzzleLog.length - 1].puzzleId).toBe('p7999');
  });
});

describe('a finished online game when the database is failing', () => {
  const seat = (sub: string) => ({ sub, username: sub, displayName: sub, avatar: '' });
  const playing = (): GameState => {
    const j = join(newGame('abcdefgh', { base: 300, inc: 0 }, seat('a'), 'w', 1000, false), seat('b'), 1000);
    if (!j.ok) throw new Error('join');
    let s = j.state;
    for (const [who, uci] of [['a', 'e2e4'], ['b', 'e7e5']]) {
      const m = applyMove(s, who, uci, 1500);
      if (!m.ok) throw new Error('move');
      s = m.state;
    }
    const r = resign(s, 'a', 2000);
    if (!r.ok || r.state.result === null) throw new Error('resign');
    return r.state;
  };

  it('is kept and tried again until the database takes it', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const store = new Map<string, unknown>([['g', playing()]]);
    let alarm = 0;
    let down = true;
    let saved = 0;
    let wiped = false;
    const ctx = {
      storage: {
        get: async <T,>(k: string) => store.get(k) as T | undefined,
        put: async (k: string, v: unknown) => { store.set(k, v); },
        getAlarm: async () => null, delete: async () => true, list: async () => new Map(), setAlarm: async (t: number) => { alarm = t; },
        deleteAll: async () => { wiped = true; },
      },
      acceptWebSocket: () => undefined,
      getWebSockets: () => [],
    };
    const DB = { prepare: () => ({ bind: () => ({ run: async () => { if (down) throw new Error('down'); saved++; }, first: async () => null, all: async () => ({ results: [] }) }) }) };
    const game = new Game(ctx, { DB } as unknown as ConstructorParameters<typeof Game>[1]);
    await game.alarm();
    expect(wiped).toBe(false);
    expect(alarm).toBeGreaterThan(Date.now());
    down = false;
    await game.alarm();
    expect(saved).toBe(1);
    expect(wiped).toBe(true);
  });
});
