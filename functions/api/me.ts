// GET /api/me    -> your public player record (or {player:null} before you claim a username)
// PUT /api/me    -> claim or change your username, display name, avatar and flair (usernames are unique)
// DELETE /api/me -> delete your account: the public record and the cloud copy; finished online games stay for the opponent but lose your link to them
// Public by design (Shashank's decision, 2026-12-12): other players see the username, display name and avatar.
import { readSession, reply, sameOrigin, type AuthEnv } from '../_lib/auth';
import { ratingRows } from '../_lib/ratings';

interface Ctx {
  request: Request;
  env: AuthEnv;
}

const USERNAME = /^[a-z0-9_]{3,20}$/;
const RESERVED = new Set(['admin', 'administrator', 'shatranj', 'support', 'staff', 'moderator', 'mod', 'system', 'root', 'help', 'official', 'guest', 'bot', 'null', 'undefined']);
// an icon name, or a small JPEG data URL from the photo cropper (about 10 KB; 40 KB is the ceiling)
const AVATAR = /^(?:[a-z0-9_-]{1,24}|data:image\/jpeg;base64,[A-Za-z0-9+/=]{1,40000})$/;
const FLAIR = /^[a-z]{0,16}$/;
const NAME_MAX = 30;

interface Row {
  username: string;
  display_name: string;
  avatar: string;
  flair: string;
}
const publicRow = (r: Row | null) => (r ? { username: r.username, displayName: r.display_name, avatar: r.avatar, flair: r.flair } : null);

export async function onRequestGet({ request, env }: Ctx): Promise<Response> {
  const sub = await readSession(request, env.SESSION_SECRET);
  if (!sub) return reply({ error: 'unauthorized' }, 401);
  const player = publicRow(await env.DB.prepare('SELECT username, display_name, avatar, flair FROM players WHERE sub = ?').bind(sub).first<Row>());
  const ratings = (await ratingRows(env.DB, sub)).map((r) => ({ speed: r.speed, rating: Math.round(r.rating), rd: Math.round(r.rd), games: r.games }));
  return reply({ player, ratings });
}

export async function onRequestPut({ request, env }: Ctx): Promise<Response> {
  if (!sameOrigin(request)) return reply({ error: 'origin' }, 403);
  const sub = await readSession(request, env.SESSION_SECRET);
  if (!sub) return reply({ error: 'unauthorized' }, 401);
  let b: { username?: unknown; displayName?: unknown; avatar?: unknown; flair?: unknown };
  try {
    b = (await request.json()) as typeof b;
  } catch {
    return reply({ error: 'invalid' }, 400);
  }
  const username = typeof b.username === 'string' ? b.username.trim().toLowerCase() : '';
  const displayName = typeof b.displayName === 'string' ? b.displayName.trim() : '';
  const avatar = typeof b.avatar === 'string' ? b.avatar : '';
  // an app from before flairs sends none: keep what is saved
  const flair = typeof b.flair === 'string' ? b.flair : null;
  if (!USERNAME.test(username) || RESERVED.has(username)) return reply({ error: 'username' }, 400);
  if (displayName.length > NAME_MAX || (avatar !== '' && !AVATAR.test(avatar)) || !FLAIR.test(flair ?? '')) return reply({ error: 'invalid' }, 400);
  const now = Date.now();
  try {
    await env.DB.prepare(
      'INSERT INTO players (sub, username, display_name, avatar, created_at, updated_at, flair) VALUES (?, ?, ?, ?, ?, ?, COALESCE(?, \'\')) ' +
        'ON CONFLICT(sub) DO UPDATE SET username = excluded.username, display_name = excluded.display_name, avatar = excluded.avatar, flair = COALESCE(?, flair), updated_at = excluded.updated_at',
    )
      .bind(sub, username, displayName, avatar, now, now, flair, flair)
      .run();
  } catch (e) {
    if (/UNIQUE/i.test(String(e))) return reply({ error: 'taken' }, 409);
    throw e;
  }
  return reply({ player: { username, displayName, avatar, flair: flair ?? '' } });
}

export async function onRequestDelete({ request, env }: Ctx): Promise<Response> {
  if (!sameOrigin(request)) return reply({ error: 'origin' }, 403);
  const sub = await readSession(request, env.SESSION_SECRET);
  if (!sub) return reply({ error: 'unauthorized' }, 401);
  const me = await env.DB.prepare('SELECT username, display_name, avatar, flair FROM players WHERE sub = ?').bind(sub).first<Row>();
  await env.DB.prepare('DELETE FROM players WHERE sub = ?').bind(sub).run();
  await env.DB.prepare('DELETE FROM sync WHERE sub = ?').bind(sub).run();
  await env.DB.prepare('DELETE FROM friendships WHERE low = ? OR high = ?').bind(sub, sub).run();
  await env.DB.prepare('DELETE FROM challenges WHERE from_sub = ? OR to_sub = ?').bind(sub, sub).run();
  await env.DB.prepare('DELETE FROM ratings WHERE sub = ?').bind(sub).run();
  await env.DB.prepare('DELETE FROM blocks WHERE blocker = ? OR blocked = ?').bind(sub, sub).run();
  // clubs you own go with you; you leave the ones you only joined
  await env.DB.prepare('DELETE FROM club_members WHERE club_id IN (SELECT id FROM clubs WHERE owner = ?)').bind(sub).run();
  await env.DB.prepare('DELETE FROM clubs WHERE owner = ?').bind(sub).run();
  await env.DB.prepare('DELETE FROM club_members WHERE sub = ?').bind(sub).run();
  await env.DB.prepare('DELETE FROM live_games WHERE white = ? OR black = ?').bind(sub, sub).run();
  await env.DB.prepare('DELETE FROM races WHERE a = ? OR b = ?').bind(sub, sub).run();
  await env.DB.prepare('DELETE FROM reports WHERE reporter = ? OR reported = ?').bind(sub, sub).run();
  // A finished game also belongs to the opponent's history, so it stays, with this player made anonymous.
  await env.DB.prepare("UPDATE games SET white_sub = NULL, white_username = 'deleted', white_name = '' WHERE white_sub = ?").bind(sub).run();
  await env.DB.prepare("UPDATE games SET black_sub = NULL, black_username = 'deleted', black_name = '' WHERE black_sub = ?").bind(sub).run();
  if (me) {
    // the PGN text names the players too
    await env.DB.prepare("UPDATE games SET pgn = REPLACE(pgn, '[White \"' || ? || '\"]', '[White \"deleted\"]') WHERE white_username = 'deleted'").bind(me.username).run();
    await env.DB.prepare("UPDATE games SET pgn = REPLACE(pgn, '[Black \"' || ? || '\"]', '[Black \"deleted\"]') WHERE black_username = 'deleted'").bind(me.username).run();
  }
  return reply({ ok: true });
}
