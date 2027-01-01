import { describe, expect, it } from 'vitest';
import { makeSession, type D1Like } from '../../functions/_lib/auth';
import { onRequestDelete, onRequestGet, onRequestPut } from '../../functions/api/me';

const origin = 'https://shatranj.test';
const SECRET = 'test-secret';

// Enough of D1 for these queries: a players table keyed by sub, with a unique username.
function fakeDb() {
  const players = new Map<string, { username: string; display_name: string; avatar: string; flair: string }>();
  const sync = new Set<string>();
  const revoked = new Map<string,{revoked_at:number;pending:number}>();
  const db: D1Like = {
    prepare: (sql: string) => ({
      bind: (...v: unknown[]) => ({
        all: async <T,>() => ({ results: [] as T[] }),
        first: async <T,>() => (sql.includes('FROM account_revocations') ? ((revoked.get(String(v[0])) ?? null) as T | null) : sql.startsWith('SELECT') ? ((players.get(String(v[0])) ?? null) as T | null) : null),
        run: async () => {
          if (sql.startsWith('INSERT INTO account_revocations')) { revoked.set(String(v[0]), {revoked_at:Number(v[1]),pending:1}); return; }
          if (sql.startsWith('UPDATE account_revocations')) { const r=revoked.get(String(v[0])); if(r)r.pending=0; return; }
          if (sql.startsWith('INSERT')) {
            const [sub, username, display_name, avatar] = v as string[];
            for (const [s, p] of players) if (s !== sub && p.username === username) throw new Error('UNIQUE constraint failed: players.username');
            players.set(sub, { username, display_name, avatar, flair: (v[6] as string | null) ?? players.get(sub)?.flair ?? '' });
          }
          if (sql.startsWith('DELETE FROM players')) players.delete(String(v[0]));
          if (sql.startsWith('DELETE FROM sync')) sync.delete(String(v[0]));
        },
      }),
    }),
  };
  return { db, players, sync };
}
// A plain object stands in for Request: browsers refuse to let code set a Cookie header, a Worker does not.
const req = (method: string, cookie: string | null, body?: unknown, o = origin): Request => {
  const h = new Map<string, string>([['origin', o]]);
  if (cookie) h.set('cookie', cookie);
  return { url: `${origin}/api/me`, method, headers: { get: (k: string) => h.get(k.toLowerCase()) ?? null }, json: async () => { if (body === undefined) throw new Error('no body'); return body; } } as unknown as Request;
};
const as = async (sub: string) => `sh_session=${await makeSession(SECRET, sub)}`;

describe('/api/me', () => {
  it('claims a username, shows it back, and refuses a taken one with 409', async () => {
    const { db } = fakeDb();
    const env = { DB: db, SESSION_SECRET: SECRET };
    expect(await (await onRequestGet({ request: req('GET', await as('a')), env })).json()).toEqual({ player: null, ratings: [] });
    const ok = await onRequestPut({ request: req('PUT', await as('a'), { username: ' Anaya_1 ', displayName: 'Anaya', avatar: 'diya', flair: 'lotus' }), env });
    expect(ok.status).toBe(200);
    expect(await (await onRequestGet({ request: req('GET', await as('a')), env })).json()).toEqual({ ratings: [], player: { username: 'anaya_1', displayName: 'Anaya', avatar: 'diya', flair: 'lotus' } });
    expect((await onRequestPut({ request: req('PUT', await as('b'), { username: 'anaya_1', displayName: 'B', avatar: '' }), env })).status).toBe(409);
    // the owner can change their own details, and keep the same username
    expect((await onRequestPut({ request: req('PUT', await as('a'), { username: 'anaya_1', displayName: 'New', avatar: '' }), env })).status).toBe(200);
  });

  it('rejects bad usernames, reserved names, oversize names and unsafe avatars', async () => {
    const env = { DB: fakeDb().db, SESSION_SECRET: SECRET };
    const put = async (b: unknown) => (await onRequestPut({ request: req('PUT', await as('a'), b), env })).status;
    expect(await put({ username: 'ab', displayName: '', avatar: '' })).toBe(400);
    expect(await put({ username: 'has space', displayName: '', avatar: '' })).toBe(400);
    expect(await put({ username: 'admin', displayName: '', avatar: '' })).toBe(400);
    expect(await put({ username: 'valid_name', displayName: 'x'.repeat(31), avatar: '' })).toBe(400);
    expect(await put({ username: 'valid_name', displayName: '', avatar: 'javascript:alert(1)' })).toBe(400);
    expect(await put({ username: 'valid_name', displayName: '', avatar: 'data:image/svg+xml;base64,AAAA' })).toBe(400);
    expect(await put({ username: 'valid_name', displayName: '', avatar: 'data:image/jpeg;base64,/9j/4AAQ' })).toBe(200);
  });

  it('needs a session and our own origin, and delete removes the record and the cloud copy', async () => {
    const { db, players, sync } = fakeDb();
    const env = { DB: db, SESSION_SECRET: SECRET };
    expect((await onRequestGet({ request: req('GET', null), env })).status).toBe(401);
    expect((await onRequestPut({ request: req('PUT', await as('a'), { username: 'valid_name' }, 'https://evil.test'), env })).status).toBe(403);
    await onRequestPut({ request: req('PUT', await as('a'), { username: 'valid_name', displayName: '', avatar: '' }), env });
    sync.add('a');
    const old = await as('a');
    expect((await onRequestDelete({ request: req('DELETE', old), env })).status).toBe(200);
    expect((await onRequestGet({request:req('GET',old),env})).status).toBe(401);
    expect(players.size).toBe(0);
    expect(sync.size).toBe(0);
  });
});
