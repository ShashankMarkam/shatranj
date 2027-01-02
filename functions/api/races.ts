// Puzzle races between friends. The two play the same Storm puzzles (same seed) at their own time; the higher score wins.
// GET            -> your races, newest first
// GET ?id=N      -> one race (the seed to play, your score and theirs once both are in)
// POST {to}      -> challenge a friend
// POST {id, score} -> hand in your score (once). Scores come from the player's device, so races are friendly, not rated.
import { readSession, reply, sameOrigin, type AuthEnv } from '../_lib/auth';

const MAX_OPEN = 5;
const MAX_SCORE = 300;
const OPEN_MS = 7 * 86_400_000; // an unanswered race stops counting against your limit after a week
interface Race { id: number; a: string; b: string; seed: number; a_score: number | null; b_score: number | null }

const view = (r: Race, sub: string, opponent: string) => {
  const meA = r.a === sub;
  const mine = meA ? r.a_score : r.b_score;
  const theirs = meA ? r.b_score : r.a_score;
  return { id: r.id, seed: r.seed, opponent, mine, theirs: mine === null ? null : theirs, waiting: mine !== null && theirs === null, result: mine !== null && theirs !== null ? (mine > theirs ? 'win' : mine < theirs ? 'loss' : 'draw') : null };
};

export async function onRequestGet({ request, env }: { request: Request; env: AuthEnv }): Promise<Response> {
  const sub = await readSession(request, env.SESSION_SECRET, undefined, env.DB);
  if (!sub) return reply({ error: 'unauthorized' }, 401);
  const id = Number(new URL(request.url).searchParams.get('id'));
  const rows = (
    await env.DB.prepare(
      `SELECT r.id AS id, r.a AS a, r.b AS b, r.seed AS seed, r.a_score AS a_score, r.b_score AS b_score, p.username AS opponent
       FROM races r JOIN players p ON p.sub = CASE WHEN r.a = ? THEN r.b ELSE r.a END
       WHERE (r.a = ? OR r.b = ?) ${id ? 'AND r.id = ?' : ''} ORDER BY r.id DESC LIMIT 30`,
    )
      .bind(...[sub, sub, sub, ...(id ? [id] : [])])
      .all<Race & { opponent: string }>()
  ).results;
  if (id) return rows[0] ? reply({ race: view(rows[0], sub, rows[0].opponent) }) : reply({ error: 'notFound' }, 404);
  return reply({ races: rows.map((r) => view(r, sub, r.opponent)) });
}

export async function onRequestPost({ request, env }: { request: Request; env: AuthEnv }): Promise<Response> {
  if (!sameOrigin(request)) return reply({ error: 'forbidden' }, 403);
  const sub = await readSession(request, env.SESSION_SECRET, undefined, env.DB);
  if (!sub) return reply({ error: 'unauthorized' }, 401);
  const b = (await request.json().catch(() => null)) as { to?: unknown; id?: unknown; score?: unknown } | null;
  if (!b) return reply({ error: 'invalid' }, 400);

  if (typeof b.to === 'string') {
    const other = await env.DB.prepare('SELECT sub FROM players WHERE username = ?').bind(b.to.toLowerCase()).first<{ sub: string }>();
    if (!other || other.sub === sub) return reply({ error: 'notFound' }, 404);
    const [low, high] = sub < other.sub ? [sub, other.sub] : [other.sub, sub];
    const friends = await env.DB.prepare("SELECT 1 AS x FROM friendships WHERE low = ? AND high = ? AND status = 'accepted'").bind(low, high).first();
    const blocked = await env.DB.prepare('SELECT 1 AS x FROM blocks WHERE (blocker = ? AND blocked = ?) OR (blocker = ? AND blocked = ?)').bind(sub, other.sub, other.sub, sub).first();
    if (!friends || blocked) return reply({ error: 'notFriend' }, 403);
    const open = await env.DB.prepare('SELECT COUNT(*) AS n FROM races WHERE (a = ? OR b = ?) AND (a_score IS NULL OR b_score IS NULL) AND created_at > ?').bind(sub, sub, Date.now() - OPEN_MS).first<{ n: number }>();
    if ((open?.n ?? 0) >= MAX_OPEN) return reply({ error: 'tooMany' }, 429);
    const seed = Math.floor(Math.random() * 2 ** 31);
    const made = await env.DB.prepare('INSERT INTO races (a, b, seed, created_at) VALUES (?, ?, ?, ?) RETURNING id').bind(sub, other.sub, seed, Date.now()).first<{ id: number }>();
    return reply({ id: made?.id }, 201);
  }

  const score = b.score;
  if (typeof b.id !== 'number' || typeof score !== 'number' || !Number.isInteger(score) || score < 0 || score > MAX_SCORE) return reply({ error: 'invalid' }, 400);
  const race = await env.DB.prepare('SELECT a, b, a_score, b_score FROM races WHERE id = ? AND (a = ? OR b = ?)').bind(b.id, sub, sub).first<{ a: string; a_score: number | null; b_score: number | null }>();
  if (!race) return reply({ error: 'notFound' }, 404);
  const meA = race.a === sub;
  if ((meA ? race.a_score : race.b_score) !== null) return reply({ error: 'already' }, 409);
  const column = meA ? 'a_score' : 'b_score';
  const saved = await env.DB.prepare(`UPDATE races SET ${column} = ? WHERE id = ? AND ${column} IS NULL RETURNING id`).bind(score, b.id).first();
  return saved ? reply({ ok: true }) : reply({ error: 'already' }, 409);
}
