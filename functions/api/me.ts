// GET /api/me    -> your public player record (or {player:null} before you claim a username)
// PUT /api/me    -> claim or change your username, display name, avatar and flair (usernames are unique)
// DELETE /api/me -> delete your account: the public record and the cloud copy; finished online games stay for the opponent but lose your link to them
// Public by design (Shashank's decision, 2026-12-12): other players see the username, display name and avatar.
import { readSession, revocationFor, subjectHash, cookieHeader, reply, sameOrigin, type AuthEnv } from '../_lib/auth';
import { ratingRows } from '../_lib/ratings';
import { forgetClubPlayer } from '../_lib/clubs';

interface Ctx {
  request: Request;
  env: AuthEnv;
}

const USERNAME = /^[a-z0-9_]{3,20}$/;
const RESERVED = new Set(['admin', 'administrator', 'shatranj', 'support', 'staff', 'moderator', 'mod', 'system', 'root', 'help', 'official', 'guest', 'bot', 'null', 'undefined']);
// an icon name, or a small JPEG data URL from the photo cropper (about 10 KB; 40 KB is the ceiling)
const AVATAR = /^(?:[a-z0-9_-]{1,24}|data:image\/jpeg;base64,[A-Za-z0-9+/=]{1,40000})$/;
/** A photo must really be a JPEG, not just text that looks like one. */
function realPhoto(avatar: string): boolean {
  if (!avatar.startsWith('data:')) return true;
  try {
    return atob(avatar.slice(avatar.indexOf(',') + 1)).startsWith('\xff\xd8\xff');
  } catch {
    return false;
  }
}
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
  const sub = await readSession(request, env.SESSION_SECRET, undefined, env.DB);
  if (!sub) return reply({ error: 'unauthorized' }, 401);
  const player = publicRow(await env.DB.prepare('SELECT username, display_name, avatar, flair FROM players WHERE sub = ?').bind(sub).first<Row>());
  const ratings = (await ratingRows(env.DB, sub)).map((r) => ({ speed: r.speed, rating: Math.round(r.rating), rd: Math.round(r.rd), games: r.games }));
  return reply({ player, ratings });
}

export async function onRequestPut({ request, env }: Ctx): Promise<Response> {
  if (!sameOrigin(request)) return reply({ error: 'origin' }, 403);
  const sub = await readSession(request, env.SESSION_SECRET, undefined, env.DB);
  if (!sub) return reply({ error: 'unauthorized' }, 401);
  let b: { username?: unknown; displayName?: unknown; avatar?: unknown; flair?: unknown };
  try {
    b = (await request.json()) as typeof b;
  } catch {
    return reply({ error: 'invalid' }, 400);
  }
  if (!b || typeof b !== 'object') return reply({ error: 'invalid' }, 400);
  const username = typeof b.username === 'string' ? b.username.trim().toLowerCase() : '';
  const displayName = typeof b.displayName === 'string' ? b.displayName.trim() : '';
  const avatar = typeof b.avatar === 'string' ? b.avatar : '';
  // an app from before flairs sends none: keep what is saved
  const flair = typeof b.flair === 'string' ? b.flair : null;
  if (!USERNAME.test(username) || RESERVED.has(username)) return reply({ error: 'username' }, 400);
  if (displayName.length > NAME_MAX || (avatar !== '' && !(AVATAR.test(avatar) && realPhoto(avatar))) || !FLAIR.test(flair ?? '')) return reply({ error: 'invalid' }, 400);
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
  // A revoked token can only finish its own *pending* deletion; it cannot touch a newly created account.
  const sub = await readSession(request, env.SESSION_SECRET);
  if (!sub) return reply({ error: 'unauthorized' }, 401);
  const prior = await revocationFor(env.DB, sub);
  if (prior && prior.pending !== 1 && !(await readSession(request, env.SESSION_SECRET, undefined, env.DB))) return reply({ error: 'unauthorized' }, 401);
  const hash = await subjectHash(sub);
  await env.DB.prepare('INSERT INTO account_revocations (subject_hash,revoked_at,pending) VALUES (?,?,1) ON CONFLICT(subject_hash) DO UPDATE SET revoked_at=MAX(revoked_at,excluded.revoked_at),pending=1').bind(hash,Date.now()).run();
  await env.DB.prepare('DELETE FROM sync WHERE sub = ?').bind(sub).run();
  await env.DB.prepare('DELETE FROM friendships WHERE low = ? OR high = ?').bind(sub, sub).run();
  await env.DB.prepare('DELETE FROM challenges WHERE from_sub = ? OR to_sub = ?').bind(sub, sub).run();
  await env.DB.prepare('DELETE FROM ratings WHERE sub = ?').bind(sub).run();
  await env.DB.prepare('DELETE FROM blocks WHERE blocker = ? OR blocked = ?').bind(sub, sub).run();
  await forgetClubPlayer(env.DB, sub);
  await env.DB.prepare('DELETE FROM live_games WHERE white = ? OR black = ?').bind(sub, sub).run();
  await env.DB.prepare('DELETE FROM races WHERE a = ? OR b = ?').bind(sub, sub).run();
  await env.DB.prepare('DELETE FROM reports WHERE reporter = ? OR reported = ?').bind(sub, sub).run();
  // The PGN names the players too, as they were called when it was played: done first, while the rows are still linked.
  await env.DB.prepare("UPDATE games SET pgn = REPLACE(pgn, '[White \"' || white_username || '\"]', '[White \"deleted\"]') WHERE white_sub = ?").bind(sub).run();
  await env.DB.prepare("UPDATE games SET pgn = REPLACE(pgn, '[Black \"' || black_username || '\"]', '[Black \"deleted\"]') WHERE black_sub = ?").bind(sub).run();
  // A finished game also belongs to the opponent's history, so it stays, with this player made anonymous.
  await env.DB.prepare("UPDATE games SET white_sub = NULL, white_username = 'deleted', white_name = '' WHERE white_sub = ?").bind(sub).run();
  await env.DB.prepare("UPDATE games SET black_sub = NULL, black_username = 'deleted', black_name = '' WHERE black_sub = ?").bind(sub).run();
  // Last, on purpose: if anything above fails, the username is still known and trying again finishes the job.
  await env.DB.prepare('DELETE FROM players WHERE sub = ?').bind(sub).run();
  await env.DB.prepare('UPDATE account_revocations SET pending=0 WHERE subject_hash=?').bind(hash).run();
  return reply({ ok: true }, 200, { 'Set-Cookie': cookieHeader('', 0) });
}
