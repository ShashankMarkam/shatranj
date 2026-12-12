import { readFileSync, readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { makeSession, touchPlayer, type D1Like } from '../../functions/_lib/auth';
import { onRequestGet as friendsGet, onRequestPost as friendsPost } from '../../functions/api/friends';
import { onRequestGet as playersGet } from '../../functions/api/players';
import { onRequestDelete as meDelete } from '../../functions/api/me';
import { onRequest as live } from '../../functions/api/live/[[path]]';

const origin = 'https://shatranj.test';
const SECRET = 'test-secret';

// The real migrations run on a real SQLite (which is what D1 is), so the SQL in the functions is tested, not imitated.
function database() {
  const raw = new DatabaseSync(':memory:');
  for (const f of readdirSync('migrations').sort()) raw.exec(readFileSync(`migrations/${f}`, 'utf8'));
  const db: D1Like = {
    prepare: (sql: string) => ({
      bind: (...v: unknown[]) => {
        const args = v as (string | number | null)[];
        return {
          first: async <T,>() => (raw.prepare(sql).get(...args) ?? null) as T | null,
          all: async <T,>() => ({ results: raw.prepare(sql).all(...args) as T[] }),
          run: async () => raw.prepare(sql).run(...args),
        };
      },
    }),
  };
  const addPlayer = (sub: string, username: string, lastSeen = 0, avatar = 'diya') =>
    raw.prepare('INSERT INTO players (sub, username, display_name, avatar, created_at, updated_at, last_seen) VALUES (?, ?, ?, ?, 1, 1, ?)').run(sub, username, username.toUpperCase(), avatar, lastSeen);
  return { db, raw, addPlayer };
}

// A plain object stands in for Request: browsers refuse to let code set a Cookie header, a Worker does not.
const req = async (sub: string, method: string, path: string, body?: unknown): Promise<Request> => {
  const h = new Map([['origin', origin], ['cookie', `sh_session=${await makeSession(SECRET, sub)}`]]);
  return { url: `${origin}${path}`, method, headers: { get: (k: string) => h.get(k.toLowerCase()) ?? null }, json: async () => body } as unknown as Request;
};
const world = () => {
  const d = database();
  d.addPlayer('a', 'anaya', 100);
  d.addPlayer('b', 'dev', 300);
  d.addPlayer('c', 'dev_two', 200);
  d.addPlayer('d', 'meera', 0, 'data:image/jpeg;base64,AAAA');
  const env = { DB: d.db, SESSION_SECRET: SECRET };
  const post = async (sub: string, body: unknown) => friendsPost({ request: await req(sub, 'POST', '/api/friends', body), env });
  const list = async (sub: string) => (await friendsGet({ request: await req(sub, 'GET', '/api/friends'), env })).json() as Promise<Record<string, { username: string; avatar: string; gameId?: string }[]>>;
  const search = async (sub: string, q: string) => ((await (await playersGet({ request: await req(sub, 'GET', `/api/players?q=${q}`), env })).json()) as { players: { username: string; relation: string | null; avatar: string }[] }).players;
  return { ...d, env, post, list, search };
};

describe('player search', () => {
  it('finds by prefix, skips yourself, needs two characters, treats _ literally, and never sends a photo', async () => {
    const w = world();
    expect((await w.search('a', 'de')).map((p) => p.username)).toEqual(['dev', 'dev_two']);
    expect((await w.search('a', 'dev_')).map((p) => p.username)).toEqual(['dev_two']);
    expect(await w.search('a', 'd')).toEqual([]);
    expect((await w.search('a', 'an')).map((p) => p.username)).toEqual([]); // that is you
    expect((await w.search('a', 'me'))[0].avatar).toBe('/api/avatar/meera');
    expect((await playersGet({ request: { url: `${origin}/api/players?q=de`, method: 'GET', headers: { get: () => null } } as unknown as Request, env: w.env })).status).toBe(401);
  });
  it('reports your relationship to each result', async () => {
    const w = world();
    await w.post('a', { action: 'request', username: 'dev' });
    await w.post('c', { action: 'request', username: 'anaya' });
    const r = await w.search('a', 'de');
    expect(Object.fromEntries(r.map((p) => [p.username, p.relation]))).toEqual({ dev: 'sent', dev_two: 'received' });
  });
});

describe('friend requests', () => {
  it('request, accept, then both see each other; remove ends it', async () => {
    const w = world();
    expect((await w.post('a', { action: 'request', username: '@Dev' })).status).toBe(200);
    expect((await w.list('b')).incoming.map((p) => p.username)).toEqual(['anaya']);
    expect((await w.list('a')).outgoing.map((p) => p.username)).toEqual(['dev']);
    expect((await w.post('a', { action: 'accept', username: 'dev' })).status).toBe(404); // you cannot accept your own request
    expect((await w.post('b', { action: 'accept', username: 'anaya' })).status).toBe(200);
    expect((await w.list('a')).friends.map((p) => p.username)).toEqual(['dev']);
    expect((await w.list('b')).friends.map((p) => p.username)).toEqual(['anaya']);
    expect((await w.post('b', { action: 'remove', username: 'anaya' })).status).toBe(200);
    expect((await w.list('a')).friends).toEqual([]);
  });
  it('asking someone who already asked you makes you friends at once; duplicates, strangers and yourself are refused', async () => {
    const w = world();
    await w.post('a', { action: 'request', username: 'dev' });
    expect(await (await w.post('b', { action: 'request', username: 'anaya' })).json()).toMatchObject({ status: 'accepted' });
    expect((await w.post('a', { action: 'request', username: 'dev' })).status).toBe(409);
    await w.post('a', { action: 'request', username: 'meera' });
    expect((await w.post('a', { action: 'request', username: 'meera' })).status).toBe(409);
    expect((await w.post('a', { action: 'request', username: 'nobody' })).status).toBe(404);
    expect((await w.post('a', { action: 'request', username: 'anaya' })).status).toBe(400);
    expect((await w.post('a', { action: 'fly', username: 'dev' })).status).toBe(400);
  });
  it('caps how many requests one player can have waiting', async () => {
    const w = world();
    for (let i = 0; i < 50; i++) {
      w.addPlayer(`x${i}`, `user_${String(i).padStart(2, '0')}`);
      expect((await w.post('a', { action: 'request', username: `user_${String(i).padStart(2, '0')}` })).status).toBe(200);
    }
    expect((await w.post('a', { action: 'request', username: 'dev' })).status).toBe(429);
  });
  it('needs a session and our own origin', async () => {
    const w = world();
    const bad = { url: `${origin}/api/friends`, method: 'POST', headers: { get: (k: string) => (k.toLowerCase() === 'origin' ? 'https://evil.test' : null) }, json: async () => ({}) } as unknown as Request;
    expect((await friendsPost({ request: bad, env: w.env })).status).toBe(403);
    const anon = { ...bad, headers: { get: (k: string) => (k.toLowerCase() === 'origin' ? origin : null) } } as unknown as Request;
    expect((await friendsPost({ request: anon, env: w.env })).status).toBe(401);
    expect((await friendsGet({ request: anon, env: w.env })).status).toBe(401);
  });
});

describe('last online', () => {
  it('sorts friends by last seen, and a visit is recorded at most every five minutes', async () => {
    const w = world();
    for (const u of ['dev', 'dev_two']) { await w.post('a', { action: 'request', username: u }); }
    await w.post('b', { action: 'accept', username: 'anaya' });
    await w.post('c', { action: 'accept', username: 'anaya' });
    expect((await w.list('a')).friends.map((p) => p.username)).toEqual(['dev', 'dev_two']); // dev was seen at 300, dev_two at 200
    const seen = () => (w.raw.prepare("SELECT last_seen AS t FROM players WHERE sub = 'a'").get() as { t: number }).t;
    w.raw.exec("UPDATE players SET last_seen = 0 WHERE sub = 'a'"); // listing friends above already counted as a visit
    await touchPlayer(w.db, 'a', 1_000_000);
    expect(seen()).toBe(1_000_000);
    await touchPlayer(w.db, 'a', 1_000_000 + 299_000);
    expect(seen()).toBe(1_000_000); // too soon: no write
    await touchPlayer(w.db, 'a', 1_000_000 + 301_000);
    expect(seen()).toBe(1_301_000);
  });
});

describe('challenging a friend', () => {
  const create = async (w: ReturnType<typeof world>, sub: string, body: unknown) => {
    const LIVE = { fetch: async () => new Response('{}') };
    return live({ request: await req(sub, 'POST', '/api/live/new', body), env: { ...w.env, LIVE }, params: { path: ['new'] } });
  };
  it('only friends can be challenged; the challenge shows in their list until they dismiss it', async () => {
    const w = world();
    expect((await create(w, 'a', { base: 300, inc: 3, side: 'w', to: 'dev' })).status).toBe(403);
    await w.post('a', { action: 'request', username: 'dev' });
    await w.post('b', { action: 'accept', username: 'anaya' });
    const r = await create(w, 'a', { base: 300, inc: 3, side: 'w', to: 'dev' });
    expect(r.status).toBe(200);
    const { id } = (await r.json()) as { id: string };
    const got = (await w.list('b')).challenges;
    expect(got).toMatchObject([{ username: 'anaya', gameId: id, base: 300, inc: 3 }]);
    expect((await w.list('a')).challenges).toEqual([]);
    await w.post('b', { action: 'dismiss', gameId: id });
    expect((await w.list('b')).challenges).toEqual([]);
  });
  it('a game with no friend named creates no challenge', async () => {
    const w = world();
    expect((await create(w, 'a', { base: 300, inc: 3, side: 'w' })).status).toBe(200);
    expect(w.raw.prepare('SELECT COUNT(*) AS n FROM challenges').get()).toMatchObject({ n: 0 });
  });
  it('an old challenge is not listed', async () => {
    const w = world();
    w.raw.prepare("INSERT INTO challenges (game_id, from_sub, to_sub, tc_base, tc_inc, created_at) VALUES ('old', 'a', 'b', 300, 3, ?)").run(Date.now() - 61 * 60_000);
    expect((await w.list('b')).challenges).toEqual([]);
  });
});

describe('deleting an account', () => {
  it('removes its friendships and challenges', async () => {
    const w = world();
    await w.post('a', { action: 'request', username: 'dev' });
    await w.post('b', { action: 'accept', username: 'anaya' });
    w.raw.prepare("INSERT INTO challenges (game_id, from_sub, to_sub, tc_base, tc_inc, created_at) VALUES ('g', 'a', 'b', 300, 3, ?)").run(Date.now());
    expect((await meDelete({ request: await req('a', 'DELETE', '/api/me'), env: w.env })).status).toBe(200);
    expect((await w.list('b')).friends).toEqual([]);
    expect(w.raw.prepare('SELECT COUNT(*) AS n FROM challenges').get()).toMatchObject({ n: 0 });
  });
});
