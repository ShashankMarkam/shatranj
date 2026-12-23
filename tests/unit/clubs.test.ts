import { readFileSync, readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { makeSession, type D1Like } from '../../functions/_lib/auth';
import { onRequestGet as clubsGet, onRequestPost as clubsPost } from '../../functions/api/clubs';
import { onRequestDelete as meDelete } from '../../functions/api/me';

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
  for (const [sub, name] of [['a', 'anaya'], ['b', 'dev'], ['c', 'meera']]) raw.prepare('INSERT INTO players (sub, username, display_name, avatar, created_at, updated_at, last_seen) VALUES (?, ?, ?, ?, 1, 1, 0)').run(sub, name, name.toUpperCase(), 'diya');
  const env = { DB: db, SESSION_SECRET: SECRET };
  const req = async (sub: string, method: string, path: string, body?: unknown) => {
    const h = new Map([['origin', origin], ['cookie', `sh_session=${await makeSession(SECRET, sub)}`]]);
    return { url: `${origin}${path}`, method, headers: { get: (k: string) => h.get(k.toLowerCase()) ?? null }, json: async () => body } as unknown as Request;
  };
  const post = async (sub: string, body: unknown) => { const r = await clubsPost({ request: await req(sub, 'POST', '/api/clubs', body), env }); return { status: r.status, body: (await r.json()) as Record<string, number | string> }; };
  const get = async (sub: string, q: string) => (await (await clubsGet({ request: await req(sub, 'GET', `/api/clubs${q}`), env })).json()) as { clubs?: { id: number; name: string; members: number; joined: boolean }[]; members?: { username: string; role: string }[]; joined?: boolean; mine?: boolean };
  return { raw, env, req, post, get };
}

describe('clubs', () => {
  it('creates, searches, joins, leaves and deletes; the owner cannot leave', async () => {
    const w = world();
    const made = await w.post('a', { action: 'create', name: 'Delhi Chess Club', description: 'Weekly games' });
    expect(made.status).toBe(200);
    const id = made.body.id as number;
    expect((await w.post('b', { action: 'create', name: 'delhi chess club' })).status).toBe(409); // names are unique ignoring case
    expect((await w.get('b', '?q=chess')).clubs).toMatchObject([{ id, name: 'Delhi Chess Club', description: 'Weekly games', members: 1, joined: false }]);
    expect((await w.post('b', { action: 'join', id })).status).toBe(200);
    expect((await w.post('b', { action: 'join', id })).status).toBe(200); // joining twice changes nothing
    const detail = await w.get('c', `?id=${id}`);
    expect(detail.members?.map((m) => m.username)).toEqual(['anaya', 'dev']);
    expect(detail.members?.[0].role).toBe('owner');
    expect((await w.get('b', '?mine=1')).clubs?.length).toBe(1);
    expect((await w.get('c', '?mine=1')).clubs?.length).toBe(0);
    expect((await w.post('a', { action: 'leave', id })).status).toBe(409);
    expect((await w.post('b', { action: 'leave', id })).status).toBe(200);
    expect((await w.post('b', { action: 'delete', id })).status).toBe(403);
    expect((await w.post('a', { action: 'delete', id })).status).toBe(200);
    expect((await w.get('a', '')).clubs).toEqual([]);
  });

  it('refuses bad or official-sounding names and enforces the limits', async () => {
    const w = world();
    for (const name of ['ab', 'x'.repeat(41), 'Shatranj Official', 'a<b>c', 'Admin Club']) expect((await w.post('a', { action: 'create', name })).status).toBe(400);
    for (let i = 1; i <= 3; i++) expect((await w.post('a', { action: 'create', name: `Club number ${i}` })).status).toBe(200);
    expect((await w.post('a', { action: 'create', name: 'Club number 4' })).status).toBe(429); // three owned at most
    const out = await clubsGet({ request: { url: `${origin}/api/clubs`, method: 'GET', headers: { get: () => null } } as unknown as Request, env: w.env });
    expect(out.status).toBe(401);
  });

  it('deleting an account removes its clubs and memberships', async () => {
    const w = world();
    const id = (await w.post('a', { action: 'create', name: 'Meera and friends' })).body.id as number;
    await w.post('b', { action: 'join', id });
    const other = (await w.post('c', { action: 'create', name: 'Another club' })).body.id as number;
    await w.post('b', { action: 'join', id: other });
    await meDelete({ request: await w.req('b', 'DELETE', '/api/me'), env: w.env });
    expect((await w.get('c', `?id=${other}`)).members?.map((m) => m.username)).toEqual(['meera']);
    await meDelete({ request: await w.req('a', 'DELETE', '/api/me'), env: w.env });
    expect((w.raw.prepare('SELECT COUNT(*) AS n FROM clubs').get() as { n: number }).n).toBe(1);
    expect((w.raw.prepare('SELECT COUNT(*) AS n FROM club_members WHERE club_id = ?').get(id) as { n: number }).n).toBe(0);
  });
});
