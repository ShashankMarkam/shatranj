// GET  /api/clubs?q=ab&mine=1 -> up to 30 clubs (by name search, or only yours), each with its member count and whether you joined
// GET  /api/clubs?id=7        -> one club with its members (username, display name, avatar only)
// POST /api/clubs             -> { action: 'create', name, description } | { action: 'join' | 'leave' | 'delete', id }
// Needs a session and a claimed username. Limits: 3 clubs owned, 10 joined, 200 members a club. The owner cannot leave, only delete.
import { readSession, reply, sameOrigin, type AuthEnv } from '../_lib/auth';

const NAME = /^[\p{L}\p{N} _'-]{3,30}$/u;
const BLOCKED = /shatranj|official|admin|support|staff|moderator/i;
const MAX_OWNED = 3;
const MAX_JOINED = 10;
const MAX_MEMBERS = 200;
const AVATAR = "CASE WHEN substr(p.avatar, 1, 5) = 'data:' THEN '/api/avatar/' || p.username ELSE p.avatar END AS avatar, p.flair AS flair";

interface Ctx {
  request: Request;
  env: AuthEnv;
}
const count = async (env: AuthEnv, sql: string, ...v: (string | number)[]) => (await env.DB.prepare(sql).bind(...v).first<{ n: number }>())?.n ?? 0;

export async function onRequestGet({ request, env }: Ctx): Promise<Response> {
  const sub = await readSession(request, env.SESSION_SECRET);
  if (!sub) return reply({ error: 'unauthorized' }, 401);
  const q = new URL(request.url).searchParams;
  const id = Number(q.get('id'));
  if (q.has('id')) {
    const c = await env.DB.prepare('SELECT c.id AS id, c.name AS name, c.description AS description, c.owner AS owner, o.username AS owner_name FROM clubs c LEFT JOIN players o ON o.sub = c.owner WHERE c.id = ?').bind(id).first<{ id: number; name: string; description: string; owner: string; owner_name: string | null }>();
    if (!c) return reply({ error: 'gone' }, 404);
    const members = (await env.DB.prepare(`SELECT p.username AS username, p.display_name AS display_name, ${AVATAR}, m.sub AS sub FROM club_members m JOIN players p ON p.sub = m.sub WHERE m.club_id = ? ORDER BY m.joined_at LIMIT 200`).bind(id).all<{ username: string; display_name: string; avatar: string; flair: string; sub: string }>()).results;
    return reply({
      club: { id: c.id, name: c.name, description: c.description, owner: c.owner_name ?? '' },
      mine: c.owner === sub,
      joined: members.some((m) => m.sub === sub),
      members: members.map((m) => ({ username: m.username, displayName: m.display_name, avatar: m.avatar, flair: m.flair, owner: m.sub === c.owner })),
    });
  }
  const term = (q.get('q') ?? '').trim().toLowerCase().slice(0, 30);
  const rows = (
    await env.DB.prepare(
      `SELECT c.id AS id, c.name AS name, c.description AS description,
         (SELECT COUNT(*) FROM club_members m WHERE m.club_id = c.id) AS members,
         EXISTS (SELECT 1 FROM club_members m WHERE m.club_id = c.id AND m.sub = ?) AS joined
       FROM clubs c WHERE (? = '' OR c.slug LIKE ? ESCAPE '\\') AND (? = 0 OR EXISTS (SELECT 1 FROM club_members m WHERE m.club_id = c.id AND m.sub = ?))
       ORDER BY members DESC, c.name LIMIT 30`,
    )
      .bind(sub, term, `%${term.replace(/[\\%_]/g, '\\$&')}%`, q.get('mine') === '1' ? 1 : 0, sub)
      .all<{ id: number; name: string; description: string; members: number; joined: number }>()
  ).results;
  return reply({ clubs: rows.map((r) => ({ id: r.id, name: r.name, description: r.description, members: r.members, joined: r.joined === 1 })) });
}

export async function onRequestPost({ request, env }: Ctx): Promise<Response> {
  if (!sameOrigin(request)) return reply({ error: 'origin' }, 403);
  const sub = await readSession(request, env.SESSION_SECRET);
  if (!sub) return reply({ error: 'unauthorized' }, 401);
  let b: { action?: unknown; id?: unknown; name?: unknown; description?: unknown };
  try {
    b = (await request.json()) as typeof b;
  } catch {
    return reply({ error: 'invalid' }, 400);
  }
  if (!(await env.DB.prepare('SELECT 1 AS x FROM players WHERE sub = ?').bind(sub).first())) return reply({ error: 'noUsername' }, 403);
  const now = Date.now();

  if (b.action === 'create') {
    const name = typeof b.name === 'string' ? b.name.trim().replace(/\s+/g, ' ') : '';
    const description = typeof b.description === 'string' ? b.description.trim() : '';
    if (!NAME.test(name) || BLOCKED.test(name) || description.length > 120) return reply({ error: 'name' }, 400);
    if ((await count(env, 'SELECT COUNT(*) AS n FROM clubs WHERE owner = ?', sub)) >= MAX_OWNED || (await count(env, 'SELECT COUNT(*) AS n FROM club_members WHERE sub = ?', sub)) >= MAX_JOINED) return reply({ error: 'limit' }, 429);
    try {
      await env.DB.prepare('INSERT INTO clubs (slug, name, description, owner, created_at) VALUES (?, ?, ?, ?, ?)').bind(name.toLowerCase(), name, description, sub, now).run();
    } catch (e) {
      if (/UNIQUE/i.test(String(e))) return reply({ error: 'taken' }, 409);
      throw e;
    }
    const made = await env.DB.prepare('SELECT id FROM clubs WHERE slug = ?').bind(name.toLowerCase()).first<{ id: number }>();
    await env.DB.prepare('INSERT INTO club_members (club_id, sub, joined_at) VALUES (?, ?, ?)').bind(made!.id, sub, now).run();
    return reply({ id: made!.id });
  }

  const id = Number(b.id);
  if (!Number.isInteger(id)) return reply({ error: 'invalid' }, 400);
  const club = await env.DB.prepare('SELECT owner FROM clubs WHERE id = ?').bind(id).first<{ owner: string }>();
  if (!club) return reply({ error: 'gone' }, 404);

  if (b.action === 'join') {
    if ((await count(env, 'SELECT COUNT(*) AS n FROM club_members WHERE sub = ?', sub)) >= MAX_JOINED) return reply({ error: 'limit' }, 429);
    if ((await count(env, 'SELECT COUNT(*) AS n FROM club_members WHERE club_id = ?', id)) >= MAX_MEMBERS) return reply({ error: 'full' }, 409);
    await env.DB.prepare('INSERT OR IGNORE INTO club_members (club_id, sub, joined_at) VALUES (?, ?, ?)').bind(id, sub, now).run();
    return reply({ ok: true });
  }
  if (b.action === 'leave') {
    if (club.owner === sub) return reply({ error: 'owner' }, 409);
    await env.DB.prepare('DELETE FROM club_members WHERE club_id = ? AND sub = ?').bind(id, sub).run();
    return reply({ ok: true });
  }
  if (b.action === 'delete') {
    if (club.owner !== sub) return reply({ error: 'forbidden' }, 403);
    await env.DB.prepare('DELETE FROM club_members WHERE club_id = ?').bind(id).run();
    await env.DB.prepare('DELETE FROM clubs WHERE id = ?').bind(id).run();
    return reply({ ok: true });
  }
  return reply({ error: 'invalid' }, 400);
}
