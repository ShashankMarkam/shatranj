import { readFileSync, readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { makeSession, type D1Like } from '../../functions/_lib/auth';
import { onRequestPut as save } from '../../functions/api/sync';
import { onRequestGet as admin } from '../../admin/functions/api/admin';
import en from '../../admin/i18n/admin.en.json';
import hi from '../../admin/i18n/admin.hi.json';

const SECRET = 'test-secret';
const OWNER = '900000000000000000001';
const ALICE = '900000000000000000002';
const GHOST = '900000000000000000003'; // signed in, never made a public profile
const today = new Date().toISOString().slice(0, 10);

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
  const now = Date.now();
  const player = (sub: string, name: string) => raw.prepare('INSERT INTO players (sub, username, display_name, avatar, created_at, updated_at, last_seen) VALUES (?, ?, ?, ?, ?, ?, ?)').run(sub, name, name.toUpperCase(), 'diya', now, now, now);
  const sync = (sub: string, data: unknown, joined = now) => raw.prepare('INSERT INTO sync (sub, data, updated_at, created_at) VALUES (?, ?, ?, ?)').run(sub, JSON.stringify(data), now, joined);
  const get = async (sub: string | null, query = 'days=7', admins: string | undefined = ` ${OWNER} ,`) => {
    const cookie = sub ? `sh_session=${await makeSession(SECRET, sub)}` : null;
    const request = { url: `https://x.test/api/admin?${query}`, headers: { get: (k: string) => (k.toLowerCase() === 'cookie' ? cookie : null) } } as unknown as Request;
    const r = await admin({ request, env: { DB: db, SESSION_SECRET: SECRET, ADMIN_SUBS: admins } });
    const text = await r.text();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return { status: r.status, text, body: JSON.parse(text) as any };
  };
  player(OWNER, 'owner');
  player(ALICE, 'alice');
  sync(ALICE, {
    v: 1, daily: [{ date: today, xp: 30, lessons: 2, puzzles: 3 }], streak: { current: 4, best: 9, lastActiveDate: today }, badges: [{ id: 'x' }], profile: { startLevel: 2 },
    progress: [{ lessonId: 'L1-U01-01', mistakes: 1, perfect: false, completedAt: today }],
    puzzleLog: [{ at: `${today}T01:00:00Z`, correct: true, themes: ['fork'] }, { at: `${today}T01:00:00Z`, correct: false, themes: ['fork', 'pin'] }],
  });
  sync(GHOST, { v: 1, daily: [] }, 0); // joined before dates were kept
  raw.prepare("INSERT INTO games (id, white_sub, black_sub, white_username, black_username, tc_base, tc_inc, result, reason, pgn, plies, started_at, ended_at, rated) VALUES ('g1', ?, ?, 'alice', 'owner', 180, 2, '1-0', 'checkmate', '', 40, ?, ?, 1)").run(ALICE, OWNER, now, now);
  raw.prepare("INSERT INTO reports (reporter, reported, reason, created_at) VALUES (?, ?, 'cheating', ?)").run(ALICE, OWNER, now);
  return { raw, db, sync, get };
}

describe('admin dashboard data', () => {
  it('opens only for the listed account, and for nobody when the list is missing', async () => {
    const w = world();
    expect((await w.get(null)).status).toBe(401);
    expect((await w.get(ALICE)).status).toBe(403);
    expect((await w.get(ALICE, 'player=owner')).status).toBe(403);
    expect((await w.get(OWNER, 'days=7', '')).status).toBe(403);
    expect((await w.get(OWNER, 'days=7', ' , ')).status).toBe(403);
    expect((await w.get(OWNER)).status).toBe(200);
  });

  it('counts accounts, activity, games and answers', async () => {
    const { body } = await world().get(OWNER);
    expect(body.totals).toMatchObject({ accounts: 3, profiles: 2, online: 2, games: 1, reports: 1 });
    expect(body.series).toHaveLength(7);
    expect(body.series[6]).toMatchObject({ day: today, active: 2, lessons: 2, puzzles: 3, games: 1, joined: 2 });
    expect(body.answers).toEqual({ solved: 1, tried: 2 });
    expect(body.speeds).toEqual({ blitz: 1 });
    expect(body.themes).toEqual([{ id: 'fork', n: 2, solved: 1 }, { id: 'pin', n: 1, solved: 0 }]);
    const alice = body.players.find((p: { username: string }) => p.username === 'alice');
    expect(alice).toMatchObject({ xp: 30, lessons: 1, puzzles: 2, solved: 1, streak: 4, games: 1 });
    expect(body.players.some((p: { username: null | string; id: string }) => p.username === null && p.id.startsWith('~'))).toBe(true);
  });

  it('can show today alone, compared with yesterday', async () => {
    const { status, body } = await world().get(OWNER, 'days=1');
    expect(status).toBe(200);
    expect(body.series).toEqual([expect.objectContaining({ day: today, active: 2, games: 1, joined: 2 })]);
    expect(body.previous).toMatchObject({ active: 0, games: 0, joined: 0 });
  });

  it('opens one player, with or without a public profile', async () => {
    const w = world();
    expect((await w.get(OWNER, 'player=alice')).body).toMatchObject({ name: 'ALICE', best: 9, stamps: 1, puzzles: 2, solved: 1, record: { games: 1, won: 1, drawn: 0 } });
    const ghost = (await w.get(OWNER)).body.players.find((p: { username: null | string }) => p.username === null);
    expect((await w.get(OWNER, `player=${ghost.id}`)).body).toMatchObject({ username: null, puzzles: 0 });
    expect((await w.get(OWNER, 'player=nobody')).status).toBe(404);
    expect((await w.get(OWNER, "player=a'b")).status).toBe(400);
  });

  it('never sends a Google user id', async () => {
    const w = world();
    for (const q of ['days=30', 'player=alice']) { const { text } = await w.get(OWNER, q); for (const s of [OWNER, ALICE, GHOST]) expect(text).not.toContain(s); }
  });

  it('survives progress that is not what the app would save', async () => {
    const w = world();
    w.sync('900000000000000000004', { v: 1, daily: ['x', 5, null, { date: '9999-01-01', xp: 1e12 }, { date: today, xp: 'lots', lessons: -5, puzzles: 1e12 }], progress: ['x'], puzzleLog: 'x', streak: 'x', profile: 7, badges: 3 });
    const r = await w.get(OWNER);
    expect(r.status).toBe(200);
    expect(r.body.series[6]).toMatchObject({ lessons: 2, puzzles: 10003 });
    const odd = r.body.players.find((p: { username: null | string; xp: number; id: string }) => p.username === null && p.id !== '~2');
    expect((await w.get(OWNER, `player=${odd.id}`)).status).toBe(200);
  });

  it('keeps the moment an account is first saved, and never moves it', async () => {
    const w = world();
    const NEW = '900000000000000000009';
    const put = async () => {
      const h = new Map([['cookie', `sh_session=${await makeSession(SECRET, NEW)}`], ['origin', 'https://x.test']]);
      const request = { url: 'https://x.test/api/sync', headers: { get: (k: string) => h.get(k.toLowerCase()) ?? null }, text: async () => '{"v":1}' } as unknown as Request;
      expect((await save({ request, env: { DB: w.db, SESSION_SECRET: SECRET } })).status).toBe(200);
      return w.raw.prepare('SELECT created_at AS c, updated_at AS u FROM sync WHERE sub = ?').get(NEW) as { c: number; u: number };
    };
    const first = await put();
    expect(first.c).toBe(first.u);
    await new Promise((r) => setTimeout(r, 15));
    const later = await put();
    expect(later.c).toBe(first.c);
    expect(later.u).toBeGreaterThan(first.u);
    const { body } = await w.get(OWNER);
    expect(body.series[6].joined).toBe(3); // owner, alice and the new one; not the account with no date
    // an old account that makes a profile today did not join today
    w.raw.prepare("INSERT INTO players (sub, username, display_name, avatar, created_at, updated_at) VALUES (?, 'ghost', '', '', ?, 1)").run(GHOST, Date.now());
    expect((await w.get(OWNER)).body.series[6].joined).toBe(3);
    expect((await w.get(OWNER, 'player=ghost')).body.joined).toBe(0);
  });

  it('refuses unknown ranges', async () => {
    const w = world();
    expect((await w.get(OWNER, 'days=9999')).status).toBe(400);
    expect((await w.get(OWNER, 'days=7&tz=abc')).status).toBe(400);
  });
});

describe('admin dashboard text', () => {
  it('has the same keys in English and Hindi, and every key the page asks for', () => {
    expect(Object.keys(hi).sort()).toEqual(Object.keys(en).sort());
    const code = readdirSync('admin/src').filter((f) => f.endsWith('.tsx')).map((f) => readFileSync(`admin/src/${f}`, 'utf8')).join('\n');
    for (const [, k] of code.matchAll(/\btx\('([\w.]+)'/g)) expect(en, k).toHaveProperty([k]);
  });
});
