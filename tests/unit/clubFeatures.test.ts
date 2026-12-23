import { readFileSync, readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { makeSession, type D1Like } from '../../functions/_lib/auth';
import { onRequestGet as clubsGet, onRequestPost as clubsPost } from '../../functions/api/clubs';
import { onRequestGet as postsGet, onRequestPost as postsPost } from '../../functions/api/club-posts';
import { MAX_BOARDS, onRequestGet as eventsGet, onRequestPost as eventsPost } from '../../functions/api/club-events';
import { onRequest as live } from '../../functions/api/live/[[path]]';
import { onRequestPost as report } from '../../functions/api/report';
import { onRequestGet as friends } from '../../functions/api/friends';
import { onRequestDelete as meDelete } from '../../functions/api/me';

const origin = 'https://x.test';
const SECRET = 'test-secret';
type Any = Record<string, never>;

/** Five players: a and b run a club each; c, d and e are ordinary. The live-game server is faked. */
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
  for (const [sub, name] of [['a', 'anaya'], ['b', 'dev'], ['c', 'meera'], ['d', 'rohan'], ['e', 'tara']]) raw.prepare('INSERT INTO players (sub, username, display_name, avatar, created_at, updated_at, last_seen) VALUES (?, ?, ?, ?, 1, 1, 0)').run(sub, name, name.toUpperCase(), 'diya');
  const seeks: { room: string | null; body: string }[] = [];
  const LIVE = {
    fetch: async (url: string, init?: RequestInit) => {
      if (url.includes('/lobby/')) {
        seeks.push({ room: new Headers(init?.headers).get('x-room'), body: String(init?.body) });
        return Response.json({ status: 'matched', id: 'arenagame001' });
      }
      const b = JSON.parse(String(init?.body)) as { id: string; base: number; opponent: { sub: string; username: string } };
      const h = new Headers(init?.headers);
      raw.prepare('INSERT INTO live_games (id, white, black, white_name, black_name, tc_base, turn, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, 1)').run(b.id, h.get('x-sub'), b.opponent.sub, h.get('x-username'), b.opponent.username, b.base, 'w');
      return Response.json({ id: b.id });
    },
  };
  const env = { DB: db, SESSION_SECRET: SECRET, LIVE };
  const req = async (sub: string, method: string, path: string, body?: unknown) => {
    const h = new Map([['origin', origin], ['cookie', `sh_session=${await makeSession(SECRET, sub)}`]]);
    return { url: `${origin}${path}`, method, headers: { get: (k: string) => h.get(k.toLowerCase()) ?? null }, json: async () => body, text: async () => JSON.stringify(body) } as unknown as Request;
  };
  type Handler = (c: { request: Request; env: typeof env }) => Promise<Response>;
  const call = (handler: Handler, method: string, path: string) => async (sub: string, arg?: unknown) => {
    const r = await handler({ request: await req(sub, method, typeof arg === 'string' ? `${path}${arg}` : path, arg), env });
    return { status: r.status, body: (await r.json()) as Any };
  };
  const club = call(clubsPost, 'POST', '/api/clubs');
  const seeClub = call(clubsGet, 'GET', '/api/clubs');
  const post = call(postsPost, 'POST', '/api/club-posts');
  const read = call(postsGet, 'GET', '/api/club-posts');
  const event = call(eventsPost, 'POST', '/api/club-events');
  const seeEvent = call(eventsGet, 'GET', '/api/club-events');
  const make = async (owner: string, name: string, extra = {}) => Number((await club(owner, { action: 'create', name, ...extra })).body.id);
  return { raw, env, req, club, seeClub, post, read, event, seeEvent, make, seeks, call };
}

describe('club membership', () => {
  it('a private club takes requests, shows outsiders nothing inside, and keeps roles apart', async () => {
    const w = world();
    const id = await w.make('a', 'Quiet Knights', { private: true, about: 'door code', country: 'IN', category: 'city', icon: 'crown' });
    expect((await w.club('c', { action: 'join', id, message: 'let me in' })).body).toMatchObject({ requested: true });
    const outside = (await w.seeClub('c', `?id=${id}`)).body as unknown as { members: unknown[]; club: { about: string }; requests: unknown[]; invite: string };
    expect([outside.members, outside.club.about, outside.requests, outside.invite]).toEqual([[], '', [], '']);
    expect((await w.read('c', `?club=${id}&kind=chat`)).status).toBe(403);
    expect((await w.seeEvent('c', `?club=${id}`)).status).toBe(403);
    expect((await w.club('c', { action: 'approve', id, username: 'meera' })).status).toBe(403);
    expect((await w.club('a', { action: 'approve', id, username: 'meera' })).status).toBe(200);
    expect((await w.club('c', { action: 'settings', id, name: 'Mine now' })).status).toBe(403);
    expect((await w.event('c', { action: 'arena', club: id, base: 300, inc: 3 })).status).toBe(403);
    // an admin cannot touch roles or another admin
    await w.club('b', { action: 'join', id });
    await w.club('a', { action: 'approve', id, username: 'dev' });
    await w.club('a', { action: 'role', id, username: 'meera', role: 'admin' });
    await w.club('a', { action: 'role', id, username: 'dev', role: 'admin' });
    expect((await w.club('c', { action: 'role', id, username: 'dev', role: '' })).status).toBe(403);
    expect((await w.club('c', { action: 'remove', id, username: 'dev' })).status).toBe(403);
    expect((await w.club('c', { action: 'remove', id, username: 'anaya' })).status).toBe(403);
    expect((await w.club('c', { action: 'delete', id })).status).toBe(403);
    // the invite link lets someone straight in
    const link = String((await w.club('a', { action: 'link', id })).body.invite);
    expect((await w.club('d', { action: 'join', invite: link })).body).toMatchObject({ ok: true, id });
    // inviting needs friendship
    expect((await w.club('a', { action: 'invite', id, username: 'tara' })).status).toBe(403);
    w.raw.prepare("INSERT INTO friendships (low, high, status, requester, created_at) VALUES ('a', 'e', 'accepted', 'a', 1)").run();
    expect((await w.club('a', { action: 'invite', id, username: 'tara' })).status).toBe(200);
    const found = (await w.seeClub('e', '?country=IN&category=city')).body as unknown as { clubs: { friends: number }[]; invites: { id: number }[] };
    expect(found.invites.map((i) => i.id)).toEqual([id]);
    expect(found.clubs[0].friends).toBe(0); // private: who is inside stays inside
    expect((await w.club('e', { action: 'join', id })).body).toMatchObject({ ok: true });
  });
});

describe('club talk', () => {
  it('is for members, hides players you blocked, limits speed, and keeps what was reported', async () => {
    const w = world();
    const id = await w.make('a', 'Talkers');
    await w.club('b', { action: 'join', id });
    expect((await w.post('c', { club: id, kind: 'chat', body: 'hi' })).status).toBe(403);
    expect((await w.post('b', { club: id, kind: 'news', body: 'fake news' })).status).toBe(403);
    expect((await w.post('b', { club: id, kind: 'chat', body: 'x'.repeat(301) })).status).toBe(400);
    expect((await w.post('b', { club: id, kind: 'chat', body: 'hello' })).status).toBe(200);
    expect((await w.post('a', { club: id, kind: 'news', body: 'meet on Friday' })).status).toBe(200);
    const chat = (await w.read('a', `?club=${id}&kind=chat`)).body.posts as unknown as { id: number; body: string; username: string }[];
    expect(chat.map((p) => [p.username, p.body])).toEqual([['dev', 'hello']]);
    // the bell tells a member about the announcement until they open the club
    const bell = async () => ((await w.call(friends as never, 'GET', '/api/friends')('b')).body.clubs as unknown as { type: string }[]).map((c) => c.type);
    expect(await bell()).toEqual(['news']);
    await w.seeClub('b', `?id=${id}`);
    expect(await bell()).toEqual([]);
    expect((await w.call(report as never, 'POST', '/api/report')('a', { postId: chat[0].id, reason: 'abuse' })).status).toBe(200);
    expect(w.raw.prepare('SELECT reported, note FROM reports').get()).toEqual({ reported: 'b', note: 'hello' });
    w.raw.prepare("INSERT INTO blocks (blocker, blocked, created_at) VALUES ('a', 'b', 1)").run();
    expect((await w.read('a', `?club=${id}&kind=chat`)).body.posts).toEqual([]);
    expect((await w.post('b', { club: id, delete: chat[0].id + 1 })).status).toBe(403); // not yours
    for (let i = 0; i < 9; i++) await w.post('b', { club: id, kind: 'chat', body: `m${i}` });
    expect((await w.post('b', { club: id, kind: 'chat', body: 'one too many' })).status).toBe(429);
    await w.post('a', { club: id, kind: 'topic', title: 'Openings', body: 'Which one?' });
    const topic = (await w.read('a', `?club=${id}&kind=topic`)).body.posts as unknown as { id: number }[];
    await w.post('a', { club: id, kind: 'reply', parent: topic[0].id, body: 'London' });
    expect(((await w.read('a', `?club=${id}&topic=${topic[0].id}`)).body.posts as unknown as unknown[]).length).toBe(2);
  });
});

describe('club events', () => {
  it('a team match is challenged, signed up, started once, and scored; an arena pairs only members', async () => {
    const w = world();
    const x = await w.make('a', 'Kings');
    const y = await w.make('b', 'Rooks');
    await w.club('c', { action: 'join', id: x });
    await w.club('d', { action: 'join', id: y });
    expect((await w.event('c', { action: 'challenge', club: x, rival: y, type: 'match' })).status).toBe(403);
    await w.event('a', { action: 'challenge', club: x, rival: y, type: 'match', base: 3 * 86400 });
    const m = Number(w.raw.prepare('SELECT id FROM club_matches').get()?.id);
    expect((await w.event('a', { action: 'accept', club: x, id: m })).status).toBe(403); // only the challenged club accepts
    expect((await w.event('b', { action: 'accept', club: y, id: m })).status).toBe(200);
    expect((await w.event('a', { action: 'start', club: x, id: m })).status).toBe(409);
    for (const [who, c] of [['a', x], ['c', x], ['b', y], ['d', y]] as const) await w.event(who, { action: 'signup', club: c, id: m });
    expect((await w.event('a', { action: 'start', club: x, id: m })).status).toBe(200);
    expect((await w.event('b', { action: 'start', club: y, id: m })).status).toBe(404);
    const games = w.raw.prepare('SELECT game_id, white_club FROM club_match_games ORDER BY board').all() as { game_id: string; white_club: number }[];
    expect(games.map((g) => g.white_club)).toEqual([x, y]);
    expect(MAX_BOARDS).toBeLessThanOrEqual(8);
    // board 1 is won by White (Kings); board 2 is abandoned
    w.raw.prepare("INSERT INTO games (id, white_sub, black_sub, white_username, black_username, tc_base, tc_inc, result, reason, pgn, plies, started_at, ended_at) VALUES (?, 'a', 'b', 'anaya', 'dev', 1, 0, '1-0', 'mate', '', 2, 1, 2)").run(games[0].game_id);
    w.raw.prepare('DELETE FROM live_games').run();
    const seen = (await w.seeEvent('b', `?club=${y}&match=${m}`)).body as unknown as { match: { mine: number; theirs: number; done: boolean }; boards: { result: string }[] };
    expect([seen.match.mine, seen.match.theirs, seen.match.done]).toEqual([0, 1, true]);
    expect(seen.boards.map((b) => b.result)).toEqual(['1-0', 'void']);

    await w.event('a', { action: 'arena', club: x, base: 300, inc: 3, startsIn: 0, minutes: 30 });
    const arena = Number(w.raw.prepare('SELECT id FROM club_arenas').get()?.id);
    const seek = w.call(live as never, 'POST', '/api/live/seek');
    const at = (who: string, body: unknown) => (async () => {
      const r = await (live as unknown as (c: unknown) => Promise<Response>)({ request: await w.req(who, 'POST', '/api/live/seek', body), env: w.env, params: { path: ['seek'] } });
      return r.status;
    })();
    void seek;
    expect(await at('d', { arena })).toBe(403); // not a member
    expect(await at('c', { arena })).toBe(200);
    expect(w.seeks).toEqual([{ room: `arena:${arena}`, body: JSON.stringify({ base: 300, inc: 3, rated: false, cancel: false }) }]);
    w.raw.prepare("INSERT INTO games (id, white_sub, black_sub, white_username, black_username, tc_base, tc_inc, result, reason, pgn, plies, started_at, ended_at) VALUES ('arenagame001', 'c', 'a', 'meera', 'anaya', 300, 3, '1-0', 'mate', '', 2, 1, 2)").run();
    const table = (await w.seeEvent('c', `?club=${x}&arena=${arena}`)).body.standings as unknown as { username: string; score: number }[];
    expect(table.map((s) => [s.username, s.score])).toEqual([['meera', 1], ['anaya', 0]]);
  });

  it('finished matches do not use up the limit, and one still signing up can be called off', async () => {
    const w = world();
    const x = await w.make('a', 'Kings');
    const y = await w.make('b', 'Rooks');
    const ask = () => w.event('a', { action: 'challenge', club: x, rival: y, type: 'match' });
    for (let i = 0; i < 5; i++) expect((await ask()).status).toBe(200);
    expect((await ask()).status).toBe(429);
    w.raw.prepare("UPDATE club_matches SET status = 'playing'").run(); // all their games are over: none is in live_games
    expect((await ask()).status).toBe(200);
    const m = Number(w.raw.prepare('SELECT MAX(id) AS id FROM club_matches').get()?.id);
    await w.event('b', { action: 'accept', club: y, id: m });
    await w.event('b', { action: 'signup', club: y, id: m });
    expect((await w.event('b', { action: 'decline', club: y, id: m })).status).toBe(200);
    expect(w.raw.prepare('SELECT COUNT(*) AS n FROM club_match_players').get()).toEqual({ n: 0 });
  });

  it('vote chess plays the most voted legal move when the time is up', async () => {
    const w = world();
    const x = await w.make('a', 'Kings');
    const y = await w.make('b', 'Rooks');
    await w.club('c', { action: 'join', id: x });
    await w.club('d', { action: 'join', id: x });
    await w.event('a', { action: 'challenge', club: x, rival: y, type: 'vote' });
    const v = Number(w.raw.prepare('SELECT id FROM club_vote_games').get()?.id);
    await w.event('b', { action: 'accept', club: y, id: v, type: 'vote' });
    expect((await w.event('b', { action: 'vote', club: y, id: v, move: 'e7e5' })).status).toBe(409);
    expect((await w.event('a', { action: 'vote', club: x, id: v, move: 'e2e5' })).status).toBe(400);
    await w.event('a', { action: 'vote', club: x, id: v, move: 'd2d4' });
    await w.event('c', { action: 'vote', club: x, id: v, move: 'e2e4' });
    await w.event('d', { action: 'vote', club: x, id: v, move: 'e2e4' });
    type Seen = { vote: { moves: string[] }; tally: unknown[] };
    expect(((await w.seeEvent('b', `?club=${y}&vote=${v}`)).body as unknown as Seen).tally).toEqual([]); // the other side sees no votes
    w.raw.prepare('UPDATE club_vote_games SET turn_ends = 1').run();
    expect(((await w.seeEvent('b', `?club=${y}&vote=${v}`)).body as unknown as Seen).vote.moves).toEqual(['e2e4']);
  });
});

describe('deleting an account', () => {
  it('leaves no trace of the player in any table, and takes their clubs with them', async () => {
    const w = world();
    const x = await w.make('a', 'Kings');
    const y = await w.make('b', 'Rooks');
    await w.club('b', { action: 'join', id: x });
    await w.club('a', { action: 'role', id: x, username: 'dev', role: 'admin' });
    await w.post('b', { club: x, kind: 'chat', body: 'hi' });
    await w.post('b', { club: x, kind: 'topic', title: 't', body: 'b' });
    await w.post('a', { club: y, kind: 'chat', body: 'x' });
    await w.club('b', { action: 'settings', id: x, name: 'Kings' });
    await w.event('a', { action: 'challenge', club: x, rival: y, type: 'match' });
    await w.event('b', { action: 'accept', club: y, id: 1 });
    await w.event('b', { action: 'signup', club: y, id: 1 });
    await w.event('a', { action: 'challenge', club: x, rival: y, type: 'vote' });
    await w.event('b', { action: 'accept', club: y, id: 1, type: 'vote' });
    w.raw.prepare("INSERT INTO club_votes (game_id, ply, sub, move) VALUES (1, 0, 'b', 'e2e4')").run();
    const r = await meDelete({ request: await w.req('b', 'DELETE', '/api/me'), env: w.env });
    expect(r.status).toBe(200);
    const tables = w.raw.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all() as { name: string }[];
    const left = tables.flatMap(({ name }) => (w.raw.prepare(`SELECT * FROM "${name}"`).all() as Record<string, unknown>[]).filter((row) => Object.values(row).includes('b')).map(() => name));
    expect(left).toEqual([]);
    expect(w.raw.prepare('SELECT COUNT(*) AS n FROM clubs').get()).toEqual({ n: 1 });
    expect(w.raw.prepare('SELECT COUNT(*) AS n FROM club_matches').get()).toEqual({ n: 0 });
  });
});
