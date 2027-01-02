// What members write inside a club. Members only, for reading and writing.
// GET  /api/club-posts?club=7&kind=chat&after=N | kind=news | note | topic   -> posts, leaving out players you blocked
// GET  /api/club-posts?club=7&topic=ID                                       -> one forum topic and its replies
// POST /api/club-posts -> { club, kind, title?, body, parent? } to write, or { club, delete: ID }
// Announcements and notes are for admins. Chat keeps the newest 200 messages a club.
import { readSession, reply, sameOrigin, type AuthEnv } from '../_lib/auth';
import { atLeast, AVATAR, logAction, roleIn } from '../_lib/clubs';

const KINDS: Record<string, { max: number; title: boolean; admin: boolean }> = {
  chat: { max: 300, title: false, admin: false },
  news: { max: 1000, title: false, admin: true },
  note: { max: 2000, title: true, admin: true },
  topic: { max: 1000, title: true, admin: false },
  reply: { max: 1000, title: false, admin: false },
};
const PER_MINUTE = 10;
const CHAT_KEEP = 200;

interface Ctx {
  request: Request;
  env: AuthEnv;
}
interface Row { id: number; kind: string; title: string; body: string; at: number; replies: number; mine: number; username: string; display_name: string; avatar: string; flair: string }
const SELECT = `SELECT x.id AS id, x.kind AS kind, x.title AS title, x.body AS body, x.created_at AS at, x.sub = ? AS mine,
  (SELECT COUNT(*) FROM club_posts r WHERE r.parent = x.id) AS replies, p.username AS username, p.display_name AS display_name, ${AVATAR}
  FROM club_posts x JOIN players p ON p.sub = x.sub
  WHERE x.club_id = ? AND NOT EXISTS (SELECT 1 FROM blocks b, (SELECT ? AS me, ? AS moderator) m WHERE (b.blocker = m.me AND b.blocked = x.sub) OR (m.moderator = 0 AND b.blocker = x.sub AND b.blocked = m.me))`;
const out = (r: Row) => ({ id: r.id, kind: r.kind, title: r.title, body: r.body, at: r.at, replies: r.replies, mine: r.mine === 1, username: r.username, displayName: r.display_name, avatar: r.avatar, flair: r.flair });

export async function onRequestGet({ request, env }: Ctx): Promise<Response> {
  const sub = await readSession(request, env.SESSION_SECRET, undefined, env.DB);
  if (!sub) return reply({ error: 'unauthorized' }, 401);
  const q = new URL(request.url).searchParams;
  const club = Number(q.get('club')) || 0;
  const role = await roleIn(env.DB, club, sub);
  if (!role) return reply({ error: 'forbidden' }, 403);
  const moderator = role === 'member' ? 0 : 1;
  const topic = Number(q.get('topic')) || 0;
  if (topic) {
    const rows = (await env.DB.prepare(`${SELECT} AND (x.id = ? AND x.kind = 'topic' OR x.parent = ?) ORDER BY x.id LIMIT 201`).bind(sub, club, sub, moderator, topic, topic).all<Row>()).results;
    return rows.some((r) => r.id === topic) ? reply({ posts: rows.map(out) }) : reply({ error: 'gone' }, 404);
  }
  const kind = q.get('kind') ?? 'chat';
  if (!['chat', 'news', 'note', 'topic'].includes(kind)) return reply({ error: 'invalid' }, 400);
  // the newest 60, put back into reading order for chat
  const rows = (await env.DB.prepare(`${SELECT} AND x.kind = ? AND x.id > ? ORDER BY x.id DESC LIMIT 60`).bind(sub, club, sub, moderator, kind, Number(q.get('after')) || 0).all<Row>()).results;
  return reply({ posts: (kind === 'chat' ? rows.reverse() : rows).map(out) });
}

export async function onRequestPost({ request, env }: Ctx): Promise<Response> {
  if (!sameOrigin(request)) return reply({ error: 'origin' }, 403);
  const sub = await readSession(request, env.SESSION_SECRET, undefined, env.DB);
  if (!sub) return reply({ error: 'unauthorized' }, 401);
  let b: { club?: unknown; kind?: unknown; title?: unknown; body?: unknown; parent?: unknown; delete?: unknown };
  try {
    b = (await request.json()) as typeof b;
  } catch {
    return reply({ error: 'invalid' }, 400);
  }
  if (!b || typeof b !== 'object') return reply({ error: 'invalid' }, 400);
  const club = Number(b.club) || 0;
  const role = await roleIn(env.DB, club, sub);
  if (!role) return reply({ error: 'forbidden' }, 403);

  if (b.delete !== undefined) {
    const post = await env.DB.prepare('SELECT sub FROM club_posts WHERE id = ? AND club_id = ?').bind(Number(b.delete) || 0, club).first<{ sub: string }>();
    if (!post) return reply({ error: 'gone' }, 404);
    if (post.sub !== sub && !atLeast(role, 'admin')) return reply({ error: 'forbidden' }, 403);
    await env.DB.prepare('DELETE FROM club_posts WHERE id = ? OR parent = ?').bind(Number(b.delete), Number(b.delete)).run();
    if (post.sub !== sub) await logAction(env.DB, club, sub, 'deletePost', post.sub);
    return reply({ ok: true });
  }

  const rule = typeof b.kind === 'string' && Object.hasOwn(KINDS, b.kind) ? KINDS[b.kind] : undefined;
  const body = typeof b.body === 'string' ? b.body.trim() : '';
  const title = typeof b.title === 'string' ? b.title.trim() : '';
  if (!rule || !body || body.length > rule.max || (rule.title && (!title || title.length > 80))) return reply({ error: 'invalid' }, 400);
  if (rule.admin && !atLeast(role, 'admin')) return reply({ error: 'forbidden' }, 403);
  let parent = 0;
  if (b.kind === 'reply') {
    parent = Number(b.parent) || 0;
    if (!(await env.DB.prepare("SELECT 1 AS x FROM club_posts WHERE id = ? AND club_id = ? AND kind = 'topic'").bind(parent, club).first())) return reply({ error: 'gone' }, 404);
  }
  const now = Date.now();
  const recent = await env.DB.prepare('SELECT COUNT(*) AS n FROM club_posts WHERE sub = ? AND created_at > ?').bind(sub, now - 60_000).first<{ n: number }>();
  if ((recent?.n ?? 0) >= PER_MINUTE) return reply({ error: 'slow' }, 429);
  await env.DB.prepare('INSERT INTO club_posts (club_id, sub, kind, parent, title, body, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(club, sub, b.kind as string, parent, rule.title ? title : '', body, now).run();
  if (b.kind === 'chat') {
    await env.DB.prepare("DELETE FROM club_posts WHERE club_id = ? AND kind = 'chat' AND id <= (SELECT id FROM club_posts WHERE club_id = ? AND kind = 'chat' ORDER BY id DESC LIMIT 1 OFFSET ?)").bind(club, club, CHAT_KEEP).run();
  }
  return reply({ ok: true });
}
