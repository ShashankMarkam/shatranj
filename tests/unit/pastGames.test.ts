import { readFileSync, readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { makeSession, type D1Like } from '../../functions/_lib/auth';
import { onRequestGet, PAGE } from '../../functions/api/games';
import { rowOf, type Sent } from '../../src/games/online';
import { endOf, type PastGame } from '../../src/games/past';
import { puzzleStats, scoreOf, statsOf } from '../../src/games/stats';
import { gamePoints, puzzlePoints, ratedBots } from '../../src/rating/history';

const SECRET = 'test-secret';
const PGN = '[White "u_a"]\n[Black "u_b"]\n[Result "1-0"]\n\n1. e4 e5 2. Qh5 Nc6 3. Bc4 Nf6 4. Qxf7# 1-0';
// The real migrations on a real SQLite, so the SQL is tested, not imitated.
function world() {
  const raw = new DatabaseSync(':memory:');
  for (const f of readdirSync('migrations').sort()) raw.exec(readFileSync(`migrations/${f}`, 'utf8'));
  const db: D1Like = {
    prepare: (sql: string) => ({
      bind: (...v: unknown[]) => {
        const a = v as (string | number | null)[];
        return { first: async <T,>() => (raw.prepare(sql).get(...a) ?? null) as T | null, all: async <T,>() => ({ results: raw.prepare(sql).all(...a) as T[] }), run: async () => raw.prepare(sql).run(...a) };
      },
    }),
  };
  const game = (id: string, white: string | null, black: string | null, at: number, change: string | null = null) => [
    // a game is only ever saved for players who exist (the database makes any other side anonymous)
    [white, black].forEach((s) => s && raw.prepare('INSERT OR IGNORE INTO players (sub, username, created_at, updated_at) VALUES (?, ?, 1, 1)').run(s, `u_${s}`)) ,
    raw.prepare('INSERT INTO games (id, white_sub, black_sub, white_username, black_username, white_name, black_name, tc_base, tc_inc, result, reason, pgn, plies, started_at, ended_at, rated, rating_change) VALUES (?, ?, ?, ?, ?, ?, ?, 600, 0, ?, ?, ?, 7, 1, ?, ?, ?)')
      .run(id, white, black, white ? `u_${white}` : 'deleted', black ? `u_${black}` : 'deleted', white ? white.toUpperCase() : '', black ? black.toUpperCase() : '', '1-0', 'checkmate', PGN, at, change ? 1 : 0, change)];
  const get = async (sub: string | null, query = '') => {
    const h = new Map(sub ? [['cookie', `sh_session=${await makeSession(SECRET, sub)}`]] : []);
    const request = { url: `https://x.test/api/games${query}`, method: 'GET', headers: { get: (k: string) => h.get(k.toLowerCase()) ?? null } } as unknown as Request;
    const r = await onRequestGet({ request, env: { DB: db, SESSION_SECRET: SECRET } });
    return { status: r.status, text: await r.clone().text(), body: (await r.json()) as { games: Sent[]; cursor: string; more: boolean; gone: string[] } };
  };
  return { game, get };
}

describe('GET /api/games?past=', () => {
  it('gives you your own finished games from your side, and no user ids', async () => {
    const w = world();
    w.game('g1', 'sub-a', 'sub-b', 100, JSON.stringify({ w: { from: 1200, to: 1212 }, b: { from: 1250, to: 1238 } }));
    w.game('g2', 'sub-b', 'sub-c', 200);
    const a = await w.get('sub-a', '?past=');
    expect(a.body.games).toHaveLength(1);
    expect(a.body.games[0]).toMatchObject({ id: 'g1', you: 'w', opponent: 'u_sub-b', rated: true, mine: { from: 1200, to: 1212 }, theirs: { from: 1250, to: 1238 } });
    expect(a.text).not.toContain('_sub"');
    const b = await w.get('sub-b', '?past=');
    expect(b.body.games.map((g) => [g.id, g.you])).toEqual([['g1', 'b'], ['g2', 'w']]);
    expect(b.body.games[0].mine).toEqual({ from: 1250, to: 1238 });
    expect((await w.get(null, '?past=')).status).toBe(401);
  });

  it('pages without losing or repeating games that ended at the same moment', async () => {
    const w = world();
    for (let i = 0; i < PAGE + 7; i++) w.game(`g${String(i).padStart(3, '0')}`, 'a', 'b', 500);
    const one = (await w.get('a', '?past=')).body;
    const two = (await w.get('a', `?past=${encodeURIComponent(one.cursor)}`)).body;
    expect([one.more, two.more]).toEqual([true, false]);
    expect(new Set([...one.games, ...two.games].map((g) => g.id)).size).toBe(PAGE + 7);
    const none = (await w.get('a', `?past=${encodeURIComponent(two.cursor)}`)).body;
    expect(none).toMatchObject({ games: [], more: false, cursor: two.cursor });
  });

  it('names the games whose other player is gone, and still lists daily games in play by default', async () => {
    const w = world();
    w.game('g1', 'a', null, 100);
    expect((await w.get('a', '?past=')).body.gone).toEqual(['g1']);
    expect((await w.get('a', '?past=999:z')).body.gone).toEqual(['g1']);
    expect((await w.get('a')).body).toEqual({ games: [] });
  });
});

const sent = (o: Partial<Sent> = {}): Sent => ({ id: 'x', you: 'w', opponent: 'ravi', name: 'Ravi', base: 600, inc: 0, result: '1-0', reason: 'checkmate', pgn: PGN, at: 0, rated: true, mine: { from: 1200, to: 1212 }, theirs: { from: 1250, to: 1238 }, ...o });
const g = (o: Partial<PastGame> = {}): PastGame => ({ id: 1, at: '2026-01-01T00:00:00Z', moves: ['e2e4', 'e7e5'], you: 'w', botId: 'asha', botRating: 1200, result: '1-0', tc: '10+0', from: 1200, to: 1216, ...o });

describe('rows from the server', () => {
  it('reads moves, speed and rating', () => {
    expect(rowOf(sent())).toMatchObject({ botId: 'ravi', botRating: 1250, tc: '10+0', speed: 'rapid', from: 1200, to: 1212, moves: ['e2e4', 'e7e5', 'd1h5', 'b8c6', 'f1c4', 'g8f6', 'h5f7'] });
  });
  it('keeps casual, daily, one-move and unreadable games', () => {
    expect(rowOf(sent({ mine: null, theirs: null, rated: false }))).toMatchObject({ botRating: 0, rated: false });
    expect(rowOf(sent({ base: 86400 })).speed).toBe('daily');
    expect(rowOf(sent({ pgn: '1. e4 1-0' })).moves).toEqual(['e2e4']);
    expect(rowOf(sent({ pgn: 'nonsense (' })).moves).toEqual([]);
  });
});

describe('statsOf', () => {
  const lost = { result: '0-1' } as const;
  const drew = { result: '1/2-1/2' } as const;
  it('tallies results, runs, opponents, openings and endings', () => {
    const s = statsOf([g({ botRating: 1400 }), g(), g(lost), g({ ...drew, botRating: 1000 }), g({ you: 'b', ...lost, botRating: 1100 })], (x) => (x.you === 'w' ? 'Italian Game' : null), (x) => (x.result === '1/2-1/2' ? null : 'resign'));
    expect(s.all).toEqual({ n: 5, won: 3, drew: 1, lost: 1 });
    expect(scoreOf(s.all)).toBe(70);
    expect(s.form).toEqual(['won', 'drew', 'lost', 'won', 'won']);
    expect(s.bestRun).toBe(2);
    expect(s.bestWin?.botRating).toBe(1400);
    expect([s.versus.stronger.n, s.versus.even.n, s.versus.weaker.n]).toEqual([1, 2, 2]);
    expect(s.openings).toEqual([{ name: 'Italian Game', n: 4, won: 2, drew: 1, lost: 1 }]);
    expect(s.ends).toEqual([{ reason: 'resign', n: 4, won: 3, drew: 0, lost: 1 }]);
    expect(s.accuracy).toBeNull();
  });
  it('averages accuracy over reviewed games only, skipping phases that were not reached', () => {
    const note = (all: number, endgame: number | null) => ({ all, opening: 90, middlegame: 70, endgame });
    expect(statsOf([g({ acc: note(80, null) }), g({ acc: note(90, 60) }), g()], () => null, () => null).accuracy).toEqual({ n: 2, all: 85, opening: 90, middlegame: 70, endgame: 60 });
  });
  it('is empty-safe', () => expect(statsOf([], () => null, () => null)).toMatchObject({ avgMoves: 0, avgOpponent: null, bestWin: null, bestRun: 0, form: [], ends: [] }));
  it('counts puzzles by theme', () => {
    const s = puzzleStats([{ correct: true, themes: ['fork', 'short'] }, { correct: true, themes: ['pin'] }, { correct: false, themes: ['fork'] }], new Set(['fork', 'pin']));
    expect(s).toMatchObject({ n: 3, right: 2, bestRun: 2, form: ['won', 'won', 'lost'] });
    expect(s.themes).toEqual([{ theme: 'fork', n: 2, won: 1, drew: 0, lost: 1 }, { theme: 'pin', n: 1, won: 1, drew: 0, lost: 0 }]);
  });
});

describe('graph points', () => {
  it('starts from the rating before the first game and ignores casual games', () => {
    expect(gamePoints([g({ at: '2026-01-02', from: 1216, to: 1230 }), g({ at: '2026-01-01' }), g({ from: undefined, to: undefined })]).map((p) => p.rating)).toEqual([1200, 1216, 1230]);
    expect(gamePoints([])).toEqual([]);
  });
  it('chains bot games in date order', () => {
    const r = ratedBots([{ at: '2', botRating: 800, result: '0-1', you: 'w' as const }, { at: '1', botRating: 800, result: '1-0', you: 'w' as const }]);
    expect(r.map((x) => [x.at, x.from, x.to])[0]).toEqual(['1', 800, 816]);
    expect(r[1].from).toBe(816);
  });
  it('reads the puzzle log', () => expect(puzzlePoints([{ at: '1', ratingAfter: 1230, delta: 30 }, { at: '2' }, { at: '3', ratingAfter: 1210, delta: -20 }]).map((p) => p.rating)).toEqual([1200, 1230, 1210]));
});

describe('endOf', () => {
  it('trusts what was stored, else reads the last position', () => {
    expect(endOf({ moves: [], reason: 'resign' })).toBe('resign');
    expect(endOf({ moves: ['f2f3', 'e7e5', 'g2g4', 'd8h4'] })).toBe('checkmate');
    expect(endOf({ moves: ['e2e4'] })).toBeNull();
  });
});
