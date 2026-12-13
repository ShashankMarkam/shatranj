import { readFileSync, readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { makeSession, type D1Like } from '../../functions/_lib/auth';
import { onRequestGet, onRequestPost } from '../../functions/api/races';

const origin = 'https://x.test';
const SECRET = 'test-secret';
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
  for (const [sub, name] of [['a', 'anaya'], ['b', 'dev'], ['c', 'meera']]) raw.prepare('INSERT INTO players (sub, username, display_name, avatar, created_at, updated_at, last_seen) VALUES (?, ?, ?, ?, 1, 1, 0)').run(sub, name, name, '');
  raw.prepare("INSERT INTO friendships (low, high, requester, status, created_at) VALUES ('a', 'b', 'a', 'accepted', 1)").run(); // anaya and dev are friends; meera is not
  const env = { DB: db, SESSION_SECRET: SECRET };
  const req = async (sub: string, method: string, path: string, body?: unknown) => {
    const h = new Map([['origin', origin], ['cookie', `sh_session=${await makeSession(SECRET, sub)}`]]);
    return { url: `${origin}${path}`, method, headers: { get: (k: string) => h.get(k.toLowerCase()) ?? null }, json: async () => body } as unknown as Request;
  };
  const post = async (sub: string, body: unknown) => { const r = await onRequestPost({ request: await req(sub, 'POST', '/api/races', body), env }); return { status: r.status, body: (await r.json()) as Record<string, unknown> }; };
  const get = async (sub: string, q = '') => { const r = await onRequestGet({ request: await req(sub, 'GET', `/api/races${q}`), env }); return { status: r.status, body: (await r.json()) as { races?: Record<string, unknown>[]; race?: Record<string, unknown> } }; };
  return { raw, post, get };
}

describe('puzzle races', () => {
  it('only friends can race; both play the same seed; the higher score wins and a score is handed in once', async () => {
    const w = world();
    expect((await w.post('a', { to: 'meera' })).status).toBe(403); // not a friend
    expect((await w.post('a', { to: 'nobody' })).status).toBe(404);
    const made = await w.post('a', { to: 'dev' });
    expect(made.status).toBe(201);
    const id = made.body.id as number;
    const [fromA, fromB] = [(await w.get('a', `?id=${id}`)).body.race!, (await w.get('b', `?id=${id}`)).body.race!];
    expect(fromA.seed).toBe(fromB.seed);
    expect(fromA).toMatchObject({ opponent: 'dev', mine: null, result: null });
    expect((await w.post('a', { id, score: 12 })).status).toBe(200);
    expect((await w.post('a', { id, score: 30 })).status).toBe(409); // once only
    expect((await w.get('a', `?id=${id}`)).body.race).toMatchObject({ mine: 12, theirs: null, waiting: true, result: null });
    expect((await w.get('b', `?id=${id}`)).body.race).toMatchObject({ mine: null, theirs: null }); // you cannot see theirs before you play
    await w.post('b', { id, score: 15 });
    expect((await w.get('a', `?id=${id}`)).body.race).toMatchObject({ mine: 12, theirs: 15, result: 'loss' });
    expect((await w.get('b', `?id=${id}`)).body.race).toMatchObject({ mine: 15, theirs: 12, result: 'win' });
  });

  it('refuses outsiders, bad scores, blocked pairs and too many open races', async () => {
    const w = world();
    const id = (await w.post('a', { to: 'dev' })).body.id as number;
    expect((await w.post('c', { id, score: 5 })).status).toBe(404); // not in this race
    expect((await w.get('c', `?id=${id}`)).status).toBe(404);
    expect((await w.post('a', { id, score: -1 })).status).toBe(400);
    expect((await w.post('a', { id, score: 1.5 })).status).toBe(400);
    expect((await w.post('a', { id, score: 9999 })).status).toBe(400);
    for (let i = 0; i < 4; i++) expect((await w.post('a', { to: 'dev' })).status).toBe(201);
    expect((await w.post('a', { to: 'dev' })).status).toBe(429); // five open is the limit
    w.raw.prepare("INSERT INTO blocks (blocker, blocked, created_at) VALUES ('b', 'a', 1)").run();
    w.raw.prepare('DELETE FROM races').run();
    expect((await w.post('a', { to: 'dev' })).status).toBe(403);
  });
});
