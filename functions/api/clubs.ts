// GET  /api/clubs?q=&mine=1&category=&country= -> up to 30 clubs, each with its member count, how many friends are in it and whether you joined;
//                                              plus the invitations waiting for you
// GET  /api/clubs?id=7  -> one club. A private club shows outsiders only its name and public description
// POST /api/clubs       -> { action, ... }:
//   create | settings           name, description, about, icon, category, country, private
//   join (id or invite, message)   join an open club, ask to join a private one, or accept an invitation or invite link
//   leave | delete | dismiss (turn an invitation down) | prefs (mute)
//   invite (username, message) | approve | decline | remove | role (username, role) | link (a new invite link)
// Needs a session and a claimed username. Limits: 3 clubs owned, 10 joined, 200 members a club. The owner cannot leave, only delete.
import { readSession, reply, sameOrigin, type AuthEnv } from '../_lib/auth';
import { atLeast, AVATAR, dropClub, logAction, roleIn, type Role } from '../_lib/clubs';

const NAME = /^[\p{L}\p{N} _'-]{3,40}$/u;
const BLOCKED = /shatranj|official|admin|support|staff|moderator/i;
export const CATEGORIES = ['', 'general', 'school', 'city', 'work', 'team', 'fun'];
const ICON = /^[a-z0-9]{1,16}$/;
const COUNTRY = /^([A-Z]{2})?$/;
const MAX_OWNED = 3;
const MAX_JOINED = 10;
const MAX_MEMBERS = 200;
const MAX_INVITES = 30;

interface Ctx {
  request: Request;
  env: AuthEnv;
}
type Body = Record<string, unknown>;
const count = async (env: AuthEnv, sql: string, ...v: (string | number)[]) => (await env.DB.prepare(sql).bind(...v).first<{ n: number }>())?.n ?? 0;
const text = (v: unknown, max: number): string | null => (v === undefined ? '' : typeof v === 'string' && v.trim().length <= max ? v.trim() : null);

interface ClubRow {
  id: number; name: string; description: string; about_members: string; icon: string; category: string; country: string; private: number; invite: string; owner_name: string | null;
}
interface Member { sub: string; username: string; display_name: string; avatar: string; flair: string; role: string; owner: string }
const person = (m: { username: string; display_name: string; avatar: string; flair: string }) => ({ username: m.username, displayName: m.display_name, avatar: m.avatar, flair: m.flair });

export async function onRequestGet({ request, env }: Ctx): Promise<Response> {
  const sub = await readSession(request, env.SESSION_SECRET, undefined, env.DB);
  if (!sub) return reply({ error: 'unauthorized' }, 401);
  const q = new URL(request.url).searchParams;
  return q.has('id') ? detail(env, sub, Number(q.get('id'))) : list(env, sub, q);
}

async function detail(env: AuthEnv, sub: string, id: number): Promise<Response> {
  const c = await env.DB.prepare('SELECT c.id AS id, c.name AS name, c.description AS description, c.about_members AS about_members, c.icon AS icon, c.category AS category, c.country AS country, c.private AS private, c.invite AS invite, o.username AS owner_name FROM clubs c LEFT JOIN players o ON o.sub = c.owner WHERE c.id = ?').bind(id).first<ClubRow>();
  if (!c) return reply({ error: 'gone' }, 404);
  const role = await roleIn(env.DB, id, sub);
  const open = role !== '' || !c.private;
  const members = (await env.DB.prepare(`SELECT m.sub AS sub, p.username AS username, p.display_name AS display_name, ${AVATAR}, m.role AS role, c.owner AS owner FROM club_members m JOIN players p ON p.sub = m.sub JOIN clubs c ON c.id = m.club_id WHERE m.club_id = ? ORDER BY m.joined_at LIMIT ${MAX_MEMBERS}`).bind(id).all<Member>()).results;
  const roleOfRow = (m: Member): Role => (m.sub === m.owner ? 'owner' : m.role === 'admin' || m.role === 'coordinator' ? m.role : 'member');
  const shown = members.map((m) => ({ ...person(m), role: roleOfRow(m) }));
  const waiting = await env.DB.prepare('SELECT invited FROM club_requests WHERE club_id = ? AND sub = ?').bind(id, sub).first<{ invited: number }>();
  const mine = await env.DB.prepare('SELECT mute FROM club_members WHERE club_id = ? AND sub = ?').bind(id, sub).first<{ mute: number }>();
  // opening the club counts as having seen what is new in it
  if (mine) await env.DB.prepare('UPDATE club_members SET seen = (SELECT COALESCE(MAX(id), 0) FROM club_posts WHERE club_id = ?) WHERE club_id = ? AND sub = ?').bind(id, id, sub).run();
  const admin = atLeast(role, 'admin');
  return reply({
    club: { id: c.id, name: c.name, description: c.description, about: role ? c.about_members : '', icon: c.icon, category: c.category, country: c.country, private: c.private === 1, owner: c.owner_name ?? '' },
    role,
    count: members.length,
    mute: mine?.mute ?? 0,
    requested: waiting?.invited === 0,
    invited: waiting?.invited === 1,
    members: open ? shown : [],
    admins: open ? shown.filter((m) => m.role !== 'member') : [],
    invite: admin ? c.invite : '',
    requests: admin ? (await env.DB.prepare(`SELECT p.username AS username, p.display_name AS display_name, ${AVATAR}, r.message AS message FROM club_requests r JOIN players p ON p.sub = r.sub WHERE r.club_id = ? AND r.invited = 0 ORDER BY r.created_at LIMIT 50`).bind(id).all<{ username: string; display_name: string; avatar: string; flair: string; message: string }>()).results.map((r) => ({ ...person(r), message: r.message })) : [],
    log: admin ? (await env.DB.prepare('SELECT a.username AS actor, l.action AS action, t.username AS target, l.created_at AS at FROM club_log l LEFT JOIN players a ON a.sub = l.sub LEFT JOIN players t ON t.sub = l.target WHERE l.club_id = ? ORDER BY l.id DESC LIMIT 40').bind(id).all<{ actor: string | null; action: string; target: string | null; at: number }>()).results : [],
  });
}

async function list(env: AuthEnv, sub: string, q: URLSearchParams): Promise<Response> {
  const term = (q.get('q') ?? '').trim().toLowerCase().slice(0, 40);
  const category = CATEGORIES.includes(q.get('category') ?? '') ? (q.get('category') ?? '') : '';
  const country = COUNTRY.test(q.get('country') ?? '') ? (q.get('country') ?? '') : '';
  const rows = (
    await env.DB.prepare(
      `SELECT c.id AS id, c.name AS name, c.description AS description, c.icon AS icon, c.category AS category, c.country AS country, c.private AS private,
         (SELECT COUNT(*) FROM club_members m WHERE m.club_id = c.id) AS members,
         (SELECT COUNT(*) FROM club_members m JOIN friendships f ON f.status = 'accepted' AND f.low = MIN(m.sub, ?) AND f.high = MAX(m.sub, ?) WHERE m.club_id = c.id AND m.sub <> ?) AS friends,
         EXISTS (SELECT 1 FROM club_members m WHERE m.club_id = c.id AND m.sub = ?) AS joined,
         EXISTS (SELECT 1 FROM club_members m WHERE m.club_id = c.id AND m.sub = ? AND (c.owner = m.sub OR m.role IN ('admin', 'coordinator'))) AS runs
       FROM clubs c WHERE (? = '' OR c.slug LIKE ? ESCAPE '\\') AND (? = 0 OR EXISTS (SELECT 1 FROM club_members m WHERE m.club_id = c.id AND m.sub = ?))
         AND (? = '' OR c.category = ?) AND (? = '' OR c.country = ?)
       ORDER BY joined DESC, friends DESC, members DESC, c.name LIMIT 30`,
    )
      .bind(sub, sub, sub, sub, sub, term, `%${term.replace(/[\\%_]/g, '\\$&')}%`, q.get('mine') === '1' ? 1 : 0, sub, category, category, country, country)
      .all<{ id: number; name: string; description: string; icon: string; category: string; country: string; private: number; members: number; friends: number; joined: number; runs: number }>()
  ).results;
  const invites = (await env.DB.prepare('SELECT c.id AS id, c.name AS name, c.icon AS icon, r.message AS message FROM club_requests r JOIN clubs c ON c.id = r.club_id WHERE r.sub = ? AND r.invited = 1 ORDER BY r.created_at DESC').bind(sub).all<{ id: number; name: string; icon: string; message: string }>()).results;
  // who is inside a private club is the members' business
  return reply({ invites, clubs: rows.map((r) => ({ ...r, private: r.private === 1, joined: r.joined === 1, runs: r.runs === 1, friends: r.private && !r.joined ? 0 : r.friends })) });
}

/** The editable fields, or null when one of them is not allowed. */
function profile(b: Body) {
  const name = typeof b.name === 'string' ? b.name.trim().replace(/\s+/g, ' ') : '';
  const description = text(b.description, 500);
  const about = text(b.about, 500);
  const icon = typeof b.icon === 'string' && ICON.test(b.icon) ? b.icon : 'person';
  const category = typeof b.category === 'string' && CATEGORIES.includes(b.category) ? b.category : '';
  const country = typeof b.country === 'string' && COUNTRY.test(b.country) ? b.country : '';
  if (!NAME.test(name) || BLOCKED.test(name) || description === null || about === null) return null;
  return { name, description, about, icon, category, country, private: b.private === true ? 1 : 0 };
}

export async function onRequestPost({ request, env }: Ctx): Promise<Response> {
  if (!sameOrigin(request)) return reply({ error: 'origin' }, 403);
  const sub = await readSession(request, env.SESSION_SECRET, undefined, env.DB);
  if (!sub) return reply({ error: 'unauthorized' }, 401);
  let b: Body;
  try {
    b = (await request.json()) as Body;
  } catch {
    return reply({ error: 'invalid' }, 400);
  }
  if (!b || typeof b !== 'object') return reply({ error: 'invalid' }, 400);
  if (!(await env.DB.prepare('SELECT 1 AS x FROM players WHERE sub = ?').bind(sub).first())) return reply({ error: 'noUsername' }, 403);
  const now = Date.now();
  const full = async (who: string) => (await count(env, 'SELECT COUNT(*) AS n FROM club_members WHERE sub = ?', who)) >= MAX_JOINED;

  if (b.action === 'create') {
    const p = profile(b);
    if (!p) return reply({ error: 'name' }, 400);
    if ((await count(env, 'SELECT COUNT(*) AS n FROM clubs WHERE owner = ?', sub)) >= MAX_OWNED || (await full(sub))) return reply({ error: 'limit' }, 429);
    try {
      await env.DB.prepare('INSERT INTO clubs (slug, name, description, owner, created_at, about_members, icon, category, country, private) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(p.name.toLowerCase(), p.name, p.description, sub, now, p.about, p.icon, p.category, p.country, p.private).run();
    } catch (e) {
      if (/UNIQUE/i.test(String(e))) return reply({ error: 'taken' }, 409);
      throw e;
    }
    const made = await env.DB.prepare('SELECT id FROM clubs WHERE slug = ?').bind(p.name.toLowerCase()).first<{ id: number }>();
    try {
      await env.DB.prepare('INSERT INTO club_members (club_id, sub, joined_at) VALUES (?, ?, ?)').bind(made!.id, sub, now).run();
    } catch (e) {
      await dropClub(env.DB, made!.id); // a club nobody can run would also keep its name taken
      throw e;
    }
    return reply({ id: made!.id });
  }

  const link = typeof b.invite === 'string' && /^[a-z0-9]{12}$/.test(b.invite) ? b.invite : '';
  const id = link ? ((await env.DB.prepare('SELECT id FROM clubs WHERE invite = ?').bind(link).first<{ id: number }>())?.id ?? 0) : Number(b.id);
  if (!Number.isInteger(id)) return reply({ error: 'invalid' }, 400);
  const club = await env.DB.prepare('SELECT owner, private FROM clubs WHERE id = ?').bind(id).first<{ owner: string; private: number }>();
  if (!club) return reply({ error: 'gone' }, 404);
  const role = await roleIn(env.DB, id, sub);

  if (b.action === 'join') {
    if (role) return reply({ ok: true, id });
    const mine = await env.DB.prepare('SELECT invited FROM club_requests WHERE club_id = ? AND sub = ?').bind(id, sub).first<{ invited: number }>();
    if (club.private && !link && mine?.invited !== 1) {
      const message = text(b.message, 140);
      if (message === null) return reply({ error: 'invalid' }, 400);
      await env.DB.prepare('INSERT OR IGNORE INTO club_requests (club_id, sub, invited, message, created_at) VALUES (?, ?, 0, ?, ?)').bind(id, sub, message, now).run();
      return reply({ ok: true, id, requested: true });
    }
    if (await full(sub)) return reply({ error: 'limit' }, 429);
    if ((await count(env, 'SELECT COUNT(*) AS n FROM club_members WHERE club_id = ?', id)) >= MAX_MEMBERS) return reply({ error: 'full' }, 409);
    await env.DB.prepare(`INSERT OR IGNORE INTO club_members (club_id, sub, joined_at, seen) SELECT ?, ?, ?, (SELECT COALESCE(MAX(id), 0) FROM club_posts WHERE club_id = ?) WHERE (SELECT COUNT(*) FROM club_members WHERE club_id = ?) < ${MAX_MEMBERS}`).bind(id, sub, now, id, id).run();
    await env.DB.prepare('DELETE FROM club_requests WHERE club_id = ? AND sub = ?').bind(id, sub).run();
    return reply({ ok: true, id });
  }
  if (b.action === 'dismiss') {
    await env.DB.prepare('DELETE FROM club_requests WHERE club_id = ? AND sub = ?').bind(id, sub).run();
    return reply({ ok: true });
  }
  if (!role) return reply({ error: 'forbidden' }, 403);

  if (b.action === 'leave') {
    if (role === 'owner') return reply({ error: 'owner' }, 409);
    await env.DB.prepare('DELETE FROM club_members WHERE club_id = ? AND sub = ?').bind(id, sub).run();
    return reply({ ok: true });
  }
  if (b.action === 'prefs') {
    await env.DB.prepare('UPDATE club_members SET mute = ? WHERE club_id = ? AND sub = ?').bind(Number(b.mute) & 7, id, sub).run();
    return reply({ ok: true });
  }
  if (!atLeast(role, 'admin')) return reply({ error: 'forbidden' }, 403);

  if (b.action === 'delete') {
    if (role !== 'owner') return reply({ error: 'forbidden' }, 403);
    await dropClub(env.DB, id);
    return reply({ ok: true });
  }
  if (b.action === 'settings') {
    const p = profile(b);
    if (!p) return reply({ error: 'name' }, 400);
    try {
      await env.DB.prepare('UPDATE clubs SET slug = ?, name = ?, description = ?, about_members = ?, icon = ?, category = ?, country = ?, private = ? WHERE id = ?').bind(p.name.toLowerCase(), p.name, p.description, p.about, p.icon, p.category, p.country, p.private, id).run();
    } catch (e) {
      if (/UNIQUE/i.test(String(e))) return reply({ error: 'taken' }, 409);
      throw e;
    }
    await logAction(env.DB, id, sub, 'settings');
    return reply({ ok: true });
  }
  if (b.action === 'link') {
    const token = Array.from(crypto.getRandomValues(new Uint8Array(12)), (x) => 'abcdefghijklmnopqrstuvwxyz0123456789'[x % 36]).join('');
    await env.DB.prepare('UPDATE clubs SET invite = ? WHERE id = ?').bind(token, id).run();
    await logAction(env.DB, id, sub, 'link');
    return reply({ invite: token });
  }

  // the rest act on one player
  const other = typeof b.username === 'string' ? await env.DB.prepare('SELECT sub FROM players WHERE username = ?').bind(b.username.trim().toLowerCase()).first<{ sub: string }>() : null;
  if (!other) return reply({ error: 'notFound' }, 404);
  const theirs = await roleIn(env.DB, id, other.sub);

  if (b.action === 'invite') {
    const message = text(b.message, 140);
    if (message === null) return reply({ error: 'invalid' }, 400);
    // only friends who take requests from you, and never someone who blocked you
    const [low, high] = sub < other.sub ? [sub, other.sub] : [other.sub, sub];
    const friend = await env.DB.prepare("SELECT 1 AS x FROM friendships WHERE low = ? AND high = ? AND status = 'accepted'").bind(low, high).first();
    if (!friend) return reply({ error: 'notFriend' }, 403);
    if (theirs) return reply({ error: 'member' }, 409);
    if ((await count(env, 'SELECT COUNT(*) AS n FROM club_requests WHERE club_id = ? AND invited = 1', id)) >= MAX_INVITES) return reply({ error: 'limit' }, 429);
    await env.DB.prepare('INSERT INTO club_requests (club_id, sub, invited, message, created_at) VALUES (?, ?, 1, ?, ?) ON CONFLICT(club_id, sub) DO UPDATE SET invited = 1, message = excluded.message').bind(id, other.sub, message, now).run();
    await logAction(env.DB, id, sub, 'invite', other.sub);
    return reply({ ok: true });
  }
  if (b.action === 'approve' || b.action === 'decline') {
    const asked = await env.DB.prepare('SELECT 1 AS x FROM club_requests WHERE club_id = ? AND sub = ? AND invited = 0').bind(id, other.sub).first();
    if (!asked) return reply({ error: 'notFound' }, 404);
    if (b.action === 'approve') {
      if (await full(other.sub)) return reply({ error: 'limit' }, 429);
      if ((await count(env, 'SELECT COUNT(*) AS n FROM club_members WHERE club_id = ?', id)) >= MAX_MEMBERS) return reply({ error: 'full' }, 409);
      await env.DB.prepare(`INSERT OR IGNORE INTO club_members (club_id, sub, joined_at) SELECT ?, ?, ? WHERE (SELECT COUNT(*) FROM club_members WHERE club_id = ?) < ${MAX_MEMBERS}`).bind(id, other.sub, now, id).run();
    }
    await env.DB.prepare('DELETE FROM club_requests WHERE club_id = ? AND sub = ?').bind(id, other.sub).run();
    await logAction(env.DB, id, sub, b.action, other.sub);
    return reply({ ok: true });
  }
  if (!theirs || theirs === 'owner') return reply({ error: 'forbidden' }, 403);
  if (b.action === 'role') {
    if (role !== 'owner') return reply({ error: 'forbidden' }, 403);
    const next = b.role === 'admin' || b.role === 'coordinator' ? b.role : '';
    await env.DB.prepare('UPDATE club_members SET role = ? WHERE club_id = ? AND sub = ?').bind(next, id, other.sub).run();
    await logAction(env.DB, id, sub, `role.${next || 'member'}`, other.sub);
    return reply({ ok: true });
  }
  if (b.action === 'remove') {
    // an admin cannot remove another admin
    if (role !== 'owner' && atLeast(theirs, 'admin')) return reply({ error: 'forbidden' }, 403);
    await env.DB.prepare('DELETE FROM club_members WHERE club_id = ? AND sub = ?').bind(id, other.sub).run();
    await logAction(env.DB, id, sub, 'remove', other.sub);
    return reply({ ok: true });
  }
  return reply({ error: 'invalid' }, 400);
}
