import { readFileSync, readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { onRequestPut as mePut } from '../../functions/api/me';
import { describe, expect, it } from 'vitest';
import { makeSession, touchPlayer, type D1Like } from '../../functions/_lib/auth';
import { onRequestGet as friendsGet, onRequestPost as friendsPost } from '../../functions/api/friends';
import { onRequestGet as playersGet } from '../../functions/api/players';
import { onRequestDelete as meDelete } from '../../functions/api/me';
import { onRequest as live } from '../../functions/api/live/[[path]]';
import { onRequestPost as reportPost } from '../../functions/api/report';
import { onRequestGet as meGet } from '../../functions/api/me';
import { loadRating, saveRating } from '../../functions/_lib/ratings';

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
  return { url: `${origin}${path}`, method, headers: { get: (k: string) => h.get(k.toLowerCase()) ?? null }, json: async () => body, text: async () => JSON.stringify(body ?? {}) } as unknown as Request;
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
  const search = async (sub: string, q: string) => ((await (await playersGet({ request: await req(sub, 'GET', `/api/players?q=${q}`), env })).json()) as { players: { username: string; relation: string | null; flair: string; avatar: string }[] }).players;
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
  it('a player can switch challenges from friends off', async () => {
    const w = world();
    await w.post('a', { action: 'request', username: 'dev' });
    await w.post('b', { action: 'accept', username: 'anaya' });
    await w.post('b', { action: 'setChallenges', value: false });
    const r = await create(w, 'a', { base: 300, inc: 3, side: 'w', to: 'dev' });
    expect([r.status, await r.json()]).toEqual([403, { error: 'closed' }]);
    await w.post('b', { action: 'setChallenges', value: true });
    expect((await create(w, 'a', { base: 420, inc: 2, side: 'w', to: 'dev' })).status).toBe(200); // a made-up time
  });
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

describe('blocking', () => {
  it('ends a friendship and its challenges, hides both from search, and stops requests either way', async () => {
    const w = world();
    await w.post('a', { action: 'request', username: 'dev' });
    await w.post('b', { action: 'accept', username: 'anaya' });
    w.raw.prepare("INSERT INTO challenges (game_id, from_sub, to_sub, tc_base, tc_inc, created_at) VALUES ('g', 'b', 'a', 300, 3, ?)").run(Date.now());
    expect((await w.post('a', { action: 'block', username: 'dev' })).status).toBe(200);
    expect((await w.list('a')).friends).toEqual([]);
    expect((await w.list('a')).challenges).toEqual([]);
    expect((await w.list('a')).blocked.map((p) => p.username)).toEqual(['dev']);
    expect((await w.search('a', 'dev')).map((p) => p.username)).toEqual(['dev_two']); // dev is gone for me...
    expect((await w.search('b', 'an')).map((p) => p.username)).toEqual([]); // ...and I am gone for dev
    expect((await w.post('b', { action: 'request', username: 'anaya' })).status).toBe(404); // looks like a player who does not exist
    expect((await w.post('a', { action: 'request', username: 'dev' })).status).toBe(409); // I must unblock first
    await w.post('a', { action: 'unblock', username: 'dev' });
    expect((await w.list('a')).blocked).toEqual([]);
    expect((await w.post('b', { action: 'request', username: 'anaya' })).status).toBe(200);
  });
});

describe('who can send me friend requests', () => {
  it('turning requests off hides you from search and refuses new requests, but not from people already linked', async () => {
    const w = world();
    expect((await w.list('c')).acceptRequests).toBe(true);
    await w.post('c', { action: 'setAccept', value: false });
    expect((await w.list('c')).acceptRequests).toBe(false);
    expect((await w.search('a', 'dev_')).map((p) => p.username)).toEqual([]);
    expect((await w.post('a', { action: 'request', username: 'dev_two' })).status).toBe(404);
    await w.post('c', { action: 'request', username: 'anaya' }); // I can still ask someone myself
    expect((await w.post('a', { action: 'accept', username: 'dev_two' })).status).toBe(200);
    await w.post('c', { action: 'setAccept', value: true });
    expect((await w.search('a', 'dev_')).map((p) => p.username)).toEqual(['dev_two']);
  });
});

describe('reports', () => {
  it('are stored with a reason, need a known player and a real reason, and are capped per day', async () => {
    const w = world();
    const post = async (sub: string, body: unknown) => reportPost({ request: await req(sub, 'POST', '/api/report', body), env: w.env });
    expect((await post('a', { username: 'dev', reason: 'cheating', gameId: 'abcdefgh1234' })).status).toBe(200);
    expect(w.raw.prepare('SELECT reporter, reported, reason, game_id AS g FROM reports').get()).toMatchObject({ reporter: 'a', reported: 'b', reason: 'cheating', g: null }); // no such game between them, so it is not attached
    expect((await post('a', { username: 'dev', reason: 'smells' })).status).toBe(400);
    expect((await post('a', { username: 'nobody', reason: 'abuse' })).status).toBe(404);
    expect((await post('a', { username: 'anaya', reason: 'abuse' })).status).toBe(400);
    for (let i = 0; i < 9; i++) expect((await post('a', { username: 'dev', reason: 'abuse' })).status).toBe(200);
    expect((await post('a', { username: 'dev', reason: 'abuse' })).status).toBe(429);
    expect((await post('b', { username: 'anaya', reason: 'abuse' })).status).toBe(200); // the cap is per reporter
  });
  it('are deleted with the account of either side', async () => {
    const w = world();
    await reportPost({ request: await req('a', 'POST', '/api/report', { username: 'dev', reason: 'abuse' }), env: w.env });
    await meDelete({ request: await req('b', 'DELETE', '/api/me'), env: w.env });
    expect(w.raw.prepare('SELECT COUNT(*) AS n FROM reports').get()).toMatchObject({ n: 0 });
  });
});

describe('ratings and rated play', () => {
  it('start at 1500 for a new player, save, show in /api/me and are removed with the account', async () => {
    const w = world();
    expect(await loadRating(w.db, 'a', 'blitz')).toMatchObject({ rating: 1500, rd: 500 });
    await saveRating(w.db, 'a', 'blitz', { rating: 1523.4, rd: 80.2, vol: 0.06 }, 1);
    await saveRating(w.db, 'a', 'blitz', { rating: 1530, rd: 75, vol: 0.06 }, 2);
    expect(await loadRating(w.db, 'a', 'blitz')).toMatchObject({ rating: 1530 });
    expect(w.raw.prepare("SELECT games FROM ratings WHERE sub = 'a'").get()).toMatchObject({ games: 2 });
    const me = (await (await meGet({ request: await req('a', 'GET', '/api/me'), env: w.env })).json()) as { ratings: unknown[] };
    expect(me.ratings).toEqual([{ speed: 'blitz', rating: 1530, rd: 75, games: 2 }]);
    await meDelete({ request: await req('a', 'DELETE', '/api/me'), env: w.env });
    expect(w.raw.prepare('SELECT COUNT(*) AS n FROM ratings').get()).toMatchObject({ n: 0 });
  });
  it('a rated game is refused for a player on a rated ban, and the Worker is told who is rated and what each player is rated', async () => {
    const w = world();
    const seen: { url: string; headers: Headers; body: string }[] = [];
    const LIVE = { fetch: async (url: string, init?: RequestInit) => { seen.push({ url, headers: new Headers(init?.headers), body: String(init?.body ?? '') }); return new Response('{"status":"waiting"}'); } };
    const call = async (sub: string, path: string, body: unknown) => live({ request: await req(sub, 'POST', `/api/live/${path}`, body), env: { ...w.env, LIVE }, params: { path: [path] } });
    await saveRating(w.db, 'a', 'blitz', { rating: 1600, rd: 60, vol: 0.06 }, 1);
    expect((await call('a', 'new', { base: 300, inc: 3, side: 'w', rated: true })).status).toBe(200);
    expect(JSON.parse(seen[0].body)).toMatchObject({ rated: true });
    expect(seen[0].headers.get('x-ratings')).toBe('blitz=1600:60');
    expect((await call('a', 'seek', { base: 300, inc: 3, rated: true })).status).toBe(200);
    expect(seen[1].url).toBe('https://live/lobby/seek');
    w.raw.exec("UPDATE players SET rated_ban_until = " + (Date.now() + 60_000) + " WHERE sub = 'a'");
    expect((await call('a', 'new', { base: 300, inc: 3, side: 'w', rated: true })).status).toBe(403);
    expect((await call('a', 'seek', { base: 300, inc: 3, rated: true })).status).toBe(403);
    expect((await call('a', 'new', { base: 300, inc: 3, side: 'w', rated: false })).status).toBe(200); // casual games are always allowed
    expect((await call('a', 'seek', { cancel: true })).status).toBe(200); // and leaving the queue is always allowed
  });

  it('shows a flair to friends, and an older app that sends none keeps it', async () => {
    const w = world();
    const put = async (body: object) => mePut({ request: await req('b', 'PUT', '/api/me', body), env: w.env });
    expect((await put({ username: 'dev', displayName: 'Dev', avatar: 'diya', flair: 'peacock' })).status).toBe(200);
    expect((await w.search('a', 'de'))[0].flair).toBe('peacock');
    expect((await put({ username: 'dev', displayName: 'Dev 2', avatar: 'diya' })).status).toBe(200);
    expect((await w.search('a', 'de'))[0].flair).toBe('peacock');
    expect((await put({ username: 'dev', displayName: 'Dev', avatar: 'diya', flair: '<b>' })).status).toBe(400);
  });
});

describe('player profile page', () => {
  const see = async (w: ReturnType<typeof world>, sub: string, u: string) => {
    const r = await playersGet({ request: await req(sub, 'GET', `/api/players?u=${u}`), env: w.env });
    return { status: r.status, body: (await r.json()) as Record<string, unknown> };
  };
  it('shows ratings and recent games from the player\'s own side, and never a user id', async () => {
    const w = world();
    await saveRating(w.db, 'b', 'blitz', { rating: 1234.6, rd: 80, vol: 0.06 }, 1);
    w.raw.prepare("INSERT INTO games (id, white_sub, black_sub, white_username, black_username, tc_base, tc_inc, result, reason, pgn, plies, started_at, ended_at) VALUES ('g1', 'a', 'b', 'anaya', 'dev', 180, 2, '1-0', 'mate', '', 4, 1, 2)").run();
    const { body } = await see(w, 'a', 'Dev');
    expect(body).toMatchObject({ username: 'dev', you: false, relation: null, blocked: false, canAdd: true, ratings: [{ speed: 'blitz', rating: 1235, games: 1 }], games: [{ result: 'lost', speed: 'blitz', opponent: 'anaya', at: 2 }] });
    expect(body).not.toHaveProperty('sub');
    expect(body).not.toHaveProperty('lastSeen'); // not friends
    expect((await see(w, 'b', 'dev')).body).toMatchObject({ you: true, canAdd: false });
  });
  it('follows the friendship, showing last seen only to friends', async () => {
    const w = world();
    await w.post('a', { action: 'request', username: 'dev' });
    expect((await see(w, 'a', 'dev')).body).toMatchObject({ relation: 'sent', canAdd: false });
    expect((await see(w, 'b', 'anaya')).body).toMatchObject({ relation: 'received' });
    await w.post('b', { action: 'accept', username: 'anaya' });
    expect((await see(w, 'a', 'dev')).body).toMatchObject({ relation: 'friend', lastSeen: 300 });
  });
  it('hides a player who blocked you, offers only unblock for one you blocked, and respects requests off', async () => {
    const w = world();
    await w.post('a', { action: 'block', username: 'dev' });
    expect((await see(w, 'b', 'anaya')).status).toBe(404);
    expect((await see(w, 'a', 'dev')).body).toMatchObject({ blocked: true, canAdd: false, ratings: [], games: [] });
    await w.post('c', { action: 'setAccept', value: false });
    await saveRating(w.db, 'c', 'blitz', { rating: 1000, rd: 80, vol: 0.06 }, 1);
    expect((await see(w, 'a', 'dev_two')).body).toMatchObject({ canAdd: false, hidden: true, ratings: [], games: [] });
    w.raw.prepare("INSERT INTO friendships (low, high, requester, status, created_at) VALUES ('a', 'c', 'a', 'accepted', 1)").run();
    expect((await see(w, 'a', 'dev_two')).body).toMatchObject({ hidden: false, ratings: [{ speed: 'blitz', rating: 1000, games: 1 }] });
    expect((await see(w, 'a', 'nobody')).status).toBe(404);
    expect((await see(w, 'a', '')).status).toBe(404);
    expect((await see(w, 'zz', 'dev')).body).toMatchObject({ canAdd: false }); // no username of their own yet
  });
  it('needs a session', async () => {
    const w = world();
    expect((await playersGet({ request: { url: `${origin}/api/players?u=dev`, method: 'GET', headers: { get: () => null } } as unknown as Request, env: w.env })).status).toBe(401);
  });
});
