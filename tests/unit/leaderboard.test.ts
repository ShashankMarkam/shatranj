import { readFileSync, readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { makeSession, type D1Like } from '../../functions/_lib/auth';
import { leagueOf, onRequestGet as leaderboard } from '../../functions/api/leaderboard';

const SECRET = 'test-secret';
// The real migrations run on a real SQLite, so the leaderboard SQL is tested, not imitated.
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
  const player = (sub: string, rating: number, games = 6, speed = 'blitz') => {
    raw.prepare('INSERT INTO players (sub, username, display_name, avatar, created_at, updated_at, last_seen) VALUES (?, ?, ?, ?, 1, 1, 0)').run(sub, `u_${sub}`, sub.toUpperCase(), 'diya');
    raw.prepare('INSERT INTO ratings (sub, speed, rating, rd, vol, games, updated_at) VALUES (?, ?, ?, 80, 0.06, ?, 1)').run(sub, speed, rating, games);
  };
  const get = async (sub: string, query: string) => {
    const h = new Map([['cookie', `sh_session=${await makeSession(SECRET, sub)}`]]);
    const request = { url: `https://x.test/api/leaderboard?${query}`, method: 'GET', headers: { get: (k: string) => h.get(k.toLowerCase()) ?? null } } as unknown as Request;
    const r = await leaderboard({ request, env: { DB: db, SESSION_SECRET: SECRET } });
    return { status: r.status, body: (await r.json()) as { players: { username: string; rating: number; you: boolean }[]; me: { rating: number; games: number } | null } };
  };
  return { raw, player, get };
}

describe('leaderboard', () => {
  it('lists the best first, only for the asked speed, and only players with enough games', async () => {
    const w = world();
    w.player('a', 1500);
    w.player('b', 1700);
    w.player('c', 1900, 2); // too few games
    w.player('d', 2100, 9, 'rapid'); // another speed
    const { body } = await w.get('a', 'speed=blitz');
    expect(body.players.map((p) => p.username)).toEqual(['u_b', 'u_a']);
    expect(body.players[1].you).toBe(true);
    expect(body.me).toEqual({ rating: 1500, games: 6 });
  });

  it('hides players who asked not to be found, except from friends, and hides blocked pairs', async () => {
    const w = world();
    w.player('a', 1500);
    w.player('b', 1700);
    w.player('c', 1600);
    w.raw.exec("UPDATE players SET accept_requests = 0 WHERE sub = 'b'");
    expect((await w.get('a', 'speed=blitz')).body.players.map((p) => p.username)).toEqual(['u_c', 'u_a']);
    w.raw.exec("INSERT INTO friendships (low, high, requester, status, created_at) VALUES ('a', 'b', 'a', 'accepted', 1)");
    expect((await w.get('a', 'speed=blitz&scope=friends')).body.players.map((p) => p.username)).toEqual(['u_b', 'u_a']);
    w.raw.exec("INSERT INTO blocks (blocker, blocked, created_at) VALUES ('c', 'a', 1)");
    expect((await w.get('a', 'speed=blitz')).body.players.map((p) => p.username)).toEqual(['u_a']);
  });

  it('needs a session and a known speed', async () => {
    const w = world();
    const r = await leaderboard({ request: { url: 'https://x.test/api/leaderboard', method: 'GET', headers: { get: () => null } } as unknown as Request, env: { DB: {} as D1Like, SESSION_SECRET: SECRET } });
    expect(r.status).toBe(401);
    expect((await w.get('a', 'speed=chess960')).status).toBe(400);
  });

  it('weekly arena: rated wins count 2, draws 1, only this week, only the asked speed', async () => {
    const w = world();
    w.player('a', 1500);
    w.player('b', 1500);
    const game = (white: string, black: string, result: string, endedAt: number, base = 300, inc = 0, rated = 1) =>
      w.raw
        .prepare("INSERT INTO games (id, white_sub, black_sub, white_username, black_username, tc_base, tc_inc, result, reason, pgn, plies, started_at, ended_at, rated) VALUES (?, ?, ?, 'x', 'y', ?, ?, ?, 'checkmate', '', 10, 1, ?, ?)")
        .run(`g${Math.random()}`, white, black, base, inc, result, endedAt, rated);
    const now = Date.now();
    game('a', 'b', '1-0', now); // a +2
    game('b', 'a', '1/2-1/2', now); // both +1
    game('a', 'b', '1-0', now, 300, 0, 0); // casual: not counted
    game('a', 'b', '1-0', now, 60, 0); // bullet: another board
    game('a', 'b', '1-0', now - 20 * 86_400_000); // long ago
    const { body } = await w.get('a', 'speed=blitz&scope=week');
    expect(body.players.map((p) => [p.username, p.rating])).toEqual([['u_a', 3], ['u_b', 1]]);
    expect(body.me).toMatchObject({ rating: 3, games: 2 });
    expect((await w.get('a', 'speed=bullet&scope=week')).body.players[0]).toMatchObject({ username: 'u_a', rating: 2 });
  });
});

describe('leagues', () => {
  it('names a league from last week’s points', () => {
    expect([0, 1, 10, 25, 90].map(leagueOf)).toEqual(['wood', 'bronze', 'silver', 'gold', 'diamond']);
  });
});

describe('club standings', () => {
  it('ranks only the members, and only for a member', async () => {
    const w = world();
    w.player('a', 1500, 2);
    w.player('b', 1700);
    w.player('c', 1900);
    w.raw.exec("INSERT INTO clubs (id, slug, name, description, owner, created_at) VALUES (1, 'k', 'K', '', 'a', 1)");
    w.raw.exec("INSERT INTO club_members (club_id, sub, joined_at) VALUES (1, 'a', 1), (1, 'b', 1)");
    expect((await w.get('a', 'speed=blitz&club=1')).body.players.map((p) => p.username)).toEqual(['u_b', 'u_a']);
    expect((await w.get('c', 'speed=blitz&club=1')).status).toBe(403);
  });
});
