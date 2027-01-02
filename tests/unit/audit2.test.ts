import { describe, expect, it } from 'vitest';
import { merge } from '../../src/sync/merge';
import { EMPTY } from '../../src/sync/merge';
import { summariseWeek } from '../../src/progress/weekly';

describe('audit fixes', () => {
  it('merges ties the same way in either order', () => {
    const a = { ...EMPTY, openingRep: [{ famId: 'x', addedAt: '1', side: 'w' }], rating: { key: 'main', readAt: '1', rapid: 900 } };
    const b = { ...EMPTY, openingRep: [{ famId: 'x', addedAt: '1', side: 'b' }], rating: { key: 'main', readAt: '1', rapid: 800 } };
    expect(merge(a as never, b as never)).toEqual(merge(b as never, a as never));
  });
  it('leaves hinted and replayed puzzles out of weekly accuracy', () => {
    const row = (puzzleId: string, extra: object) => ({ puzzleId, at: '2027-01-01T12:00:00Z', correct: false, ...extra });
    const log = [...[1, 2, 3, 4, 5].map((i) => row(`p${i}`, { correct: true })), row('r', { review: true }), row('h', { outcome: 'assisted' })];
    expect(summariseWeek(['2027-01-01'], [], log as never, []).accNow).toBe(100);
  });
});

describe('coach solve step', () => {
  it('is done only by puzzles of the set theme', async () => {
    const { doneSteps } = await import('../../src/coach/steps');
    const base = { lessons: 0, puzzles: 0, reviews: 0, games: 0, themes: {} };
    const plan = { date: 'd', level: 2, focus: null, ticked: [], base, steps: [{ kind: 'solve', to: '/', what: 'defensiveMove', need: 5 }] };
    expect(doneSteps(plan as never, { ...base, puzzles: 9, themes: { mate: 9 } })).toEqual([false]);
    expect(doneSteps(plan as never, { ...base, puzzles: 5, themes: { defensiveMove: 5 } })).toEqual([true]);
  });
});

describe('bots and import', () => {
  it('gives assisted games no rating change', async () => {
    const { ratedBots } = await import('../../src/rating/history');
    const [g] = ratedBots([{ at: '1', botRating: 1500, result: '1-0', you: 'w' as const, assisted: true }]);
    expect(g.to).toBe(g.from);
  });
  it('keeps two untimed games between the same players apart, and splits files without Event tags', async () => {
    const { listGame, splitPgn } = await import('../../src/games/importer');
    const pgn = (moves: string) => `[White "a"]\n[Black "b"]\n[Date "2027.01.01"]\n\n${moves} *`;
    const one = pgn('1. e4 e5 2. Nf3 Nc6 3. Bb5'), two = pgn('1. d4 d5 2. c4 e6 3. Nc3');
    expect(splitPgn(`${one}\n\n${two}`)).toHaveLength(2);
    expect(listGame(one, '')!.id).not.toBe(listGame(two, '')!.id);
  });
  it('names a time control as online play does', async () => {
    const { speedOf } = await import('../../src/coach/mistakes');
    expect(speedOf('480+0')).toBe('rapid');
    expect(speedOf('86400+0')).toBe('daily');
  });
});

describe('account deletion in the database', () => {
  it('leaves nothing behind for a write that arrives late', async () => {
    const { DatabaseSync } = await import('node:sqlite');
    const { readFileSync, readdirSync } = await import('node:fs');
    const db = new DatabaseSync(':memory:');
    for (const f of readdirSync('migrations').sort()) db.exec(readFileSync(`migrations/${f}`, 'utf8'));
    db.exec("INSERT INTO players (sub,username,created_at,updated_at) VALUES ('a','ann',1,1),('b','bo',1,1)");
    db.exec("DELETE FROM players WHERE sub='a'");
    db.exec("INSERT INTO games (id,white_sub,black_sub,white_username,black_username,white_name,tc_base,tc_inc,result,reason,pgn,plies,started_at,ended_at) VALUES ('g','a','b','ann','bo','Ann',60,0,'1-0','resign','[White \"ann\"]',2,1,2)");
    expect(db.prepare('SELECT white_sub, white_username, pgn, black_sub FROM games').get()).toEqual({ white_sub: null, white_username: 'deleted', pgn: '[White "deleted"]', black_sub: 'b' });
  });
});

describe('one live game at a time', () => {
  it('sends a second search back to the game still being played, even after a lobby restart', async () => {
    const { LobbyCore } = await import('../../src/live/lobby');
    const saved = new Map<string, { id: string; at: number }>();
    let on = true;
    const deps = { newId: () => 'g1', coin: () => true, blockedAmong: async () => new Set<string>(), create: async () => true, playing: async () => on, save: async (s: string, m: { id: string; at: number }) => { saved.set(s, m); }, load: async (s: string) => saved.get(s) };
    const seek = (sub: string, searchId: string) => ({ seat: { sub, username: sub, displayName: sub, avatar: '' }, base: 300, inc: 3, rated: true, rating: 1500, searchId });
    const first = new LobbyCore(deps);
    await first.seek(seek('a', '1'), 0);
    await first.seek(seek('b', '1'), 1);
    const restarted = new LobbyCore(deps);
    expect(await restarted.seek(seek('a', '2'), 100_000)).toEqual({ status: 'matched', id: 'g1', held: true });
    on = false;
    expect(await restarted.seek(seek('a', '3'), 100_001)).toEqual({ status: 'waiting' });
  });
});

describe('signing out', () => {
  it('ends that token on the server', async () => {
    const { DatabaseSync } = await import('node:sqlite');
    const { readFileSync, readdirSync } = await import('node:fs');
    const { endSession, makeSession, readSession } = await import('../../functions/_lib/auth');
    const raw = new DatabaseSync(':memory:');
    for (const f of readdirSync('migrations').sort()) raw.exec(readFileSync(`migrations/${f}`, 'utf8'));
    const db = { prepare: (sql: string) => ({ bind: (...v: (string | number)[]) => ({ first: async () => raw.prepare(sql).get(...v) ?? null, all: async () => ({ results: raw.prepare(sql).all(...v) }), run: async () => raw.prepare(sql).run(...v) }) }) } as never;
    const cookie = `sh_session=${await makeSession('s', 'u1')}`;
    const request = { headers: { get: () => cookie } } as unknown as Request;
    expect(await readSession(request, 's', undefined, db)).toBe('u1');
    await endSession(request, 's', db);
    expect(await readSession(request, 's', undefined, db)).toBeNull();
  });
});

describe('club posts and blocks', () => {
  it('hides both ways for members, but never hides a post from a moderator who was blocked', async () => {
    const { DatabaseSync } = await import('node:sqlite');
    const raw = new DatabaseSync(':memory:');
    raw.exec('CREATE TABLE blocks (blocker TEXT, blocked TEXT); CREATE TABLE posts (sub TEXT); INSERT INTO posts VALUES (\'author\'); INSERT INTO blocks VALUES (\'author\', \'reader\');');
    const { readFileSync } = await import('node:fs');
    const filter = /NOT EXISTS \(SELECT 1 FROM blocks[\s\S]*?m\.me\)\)/.exec(readFileSync('functions/api/club-posts.ts', 'utf8'))![0];
    const seen = (moderator: number) => raw.prepare(`SELECT * FROM posts x WHERE ${filter}`).all('reader', moderator).length;
    expect(seen(0)).toBe(0);
    expect(seen(1)).toBe(1);
  });
});

describe('declining a challenge', () => {
  it('ends the waiting game, and only the invited player can do it', async () => {
    const { declineInvite, newGame } = await import('../../src/live/game');
    const g = { ...newGame('abcdefgh', { base: 300, inc: 0 }, { sub: 'a', username: 'a', displayName: '', avatar: '' }, 'w', 0), invitedSub: 'b' };
    expect(declineInvite(g, 'c', 1).ok).toBe(false);
    expect(declineInvite(g, 'b', 1).state).toMatchObject({ status: 'ended', result: null, reason: 'aborted' });
  });
});

describe('sync across two devices', () => {
  it('keeps every tried puzzle, adds up streak days and takes the newest goal', async () => {
    const { merge, EMPTY } = await import('../../src/sync/merge');
    const day = (date: string) => ({ date, xp: 10, lessons: 1, puzzles: 0, goalMet: true });
    const streak = { key: 'main' as const, current: 1, best: 1, lastActiveDate: '2027-01-02', freezes: 0, freezeUsedDates: [] };
    const profile = { onboarded: true, startLevel: 1, dailyGoal: 1 as const };
    const a = { ...EMPTY, seen: ['p1'], daily: [day('2027-01-01')], streak: { ...streak, lastActiveDate: '2027-01-01' }, profile: { ...profile, goalAt: '2027-01-01' } };
    const b = { ...EMPTY, seen: ['p2'], daily: [day('2027-01-02')], streak, profile: { ...profile, dailyGoal: 5 as const, goalAt: '2027-01-02' } };
    for (const m of [merge(a, b), merge(b, a)]) {
      expect(m.seen).toEqual(['p1', 'p2']);
      expect(m.streak).toMatchObject({ current: 2, best: 2 });
      expect(m.profile?.dailyGoal).toBe(5);
    }
  });
});
