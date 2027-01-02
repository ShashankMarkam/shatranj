// GET /api/admin?days=1|7|30|90|365&tz=330  -> everything the owner's dashboard shows for that period
// GET /api/admin?player=<username or ~number> -> one player in detail
// Read-only, and only for the accounts listed in the ADMIN_SUBS secret (Google user ids, separated by commas).
// It must never answer with a Google user id. Saved progress comes from the players' own devices, so every date and number in it is checked here.
import { readSession, reply, type AuthEnv } from '../../../functions/_lib/auth';
import { speedOf } from '../../../src/live/game';

export type Env = AuthEnv & { ADMIN_SUBS?: string };
const DAY = 86_400_000;
const FIRST_TRY = "COALESCE(json_extract(e.value, '$.review'), 0) != 1 AND COALESCE(json_extract(e.value, '$.outcome'), '') NOT IN ('assisted', 'revealed')";
export const RANGES = [1, 7, 30, 90, 365]; // 1: today so far, compared with yesterday
const ONLINE_MS = 10 * 60_000; // last_seen is written at most every five minutes
const AVATAR = "CASE WHEN substr(p.avatar, 1, 5) = 'data:' THEN '/api/avatar/' || p.username ELSE COALESCE(p.avatar, '') END";
const NAME = "COALESCE(NULLIF(p.display_name, ''), p.username, '')";

// one field of a saved row; json_extract throws on text that is not JSON, so rows that are not objects count as empty
const field = (k: string, e = 'e') => `CASE WHEN ${e}.type = 'object' THEN json_extract(${e}.value, '$.${k}') END`;
const num = (k: string) => `MIN(MAX(COALESCE(CAST(${field(k)} AS INTEGER), 0), 0), 10000)`;
const list = (k: string) => `json_each(s.data, '$.${k}') e`;
const DAILY = `SELECT s.sub AS sub, ${field('date')} AS day, ${num('lessons')} AS lessons, ${num('puzzles')} AS puzzles, ${num('xp')} AS xp FROM sync s, ${list('daily')}`;
const EVERYONE = 'SELECT sub FROM players UNION SELECT sub FROM sync';
const JOINED = 'COALESCE(s.created_at, p.created_at, 0)'; // 0: before join dates were kept
const SEEN = 'MAX(COALESCE(p.last_seen, 0), COALESCE(s.updated_at, 0))';

const isDay = (d: unknown): d is string => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d);
const n0 = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? Math.min(Math.max(Math.round(v), 0), 1e6) : 0);

/** The signed-in owner's id, or the refusal to send back. */
export async function ownerOf(request: Request, env: Env): Promise<string | Response> {
  const sub = await readSession(request, env.SESSION_SECRET, undefined, env.DB);
  if (!sub) return reply({ error: 'unauthorized' }, 401);
  if (!(env.ADMIN_SUBS ?? '').split(',').map((x) => x.trim()).filter(Boolean).includes(sub)) return reply({ error: 'forbidden' }, 403);
  return sub;
}

export async function onRequestGet({ request, env }: { request: Request; env: Env }): Promise<Response> {
  const sub = await ownerOf(request, env);
  if (typeof sub !== 'string') return sub;
  const q = new URL(request.url).searchParams;
  const player = q.get('player');
  if (player !== null) return onePlayer(env, player);
  const days = Number(q.get('days') ?? 30);
  const tz = Number(q.get('tz') ?? 0);
  if (!RANGES.includes(days) || !Number.isInteger(tz) || Math.abs(tz) > 14 * 60) return reply({ error: 'invalid' }, 400);
  return reply(await overview(env, sub, days, tz));
}

// shortcut: reads every account's saved progress on each load; keep daily totals in a table once there are a few thousand accounts
export async function overview(env: Env, me: string, days: number, tz: number) {
  const now = Date.now();
  const shift = tz * 60;
  const dayOf = (ms: number) => new Date(ms + tz * 60_000).toISOString().slice(0, 10);
  const today = dayOf(now);
  const from = dayOf(now - (days - 1) * DAY);
  const before = dayOf(now - (2 * days - 1) * DAY); // the same length of time just before, to compare with
  const since = Date.parse(from) - tz * 60_000;
  const sinceBefore = Date.parse(before) - tz * 60_000;
  const all = async <T>(sql: string, ...v: unknown[]) => (await env.DB.prepare(sql).bind(...v).all<T>()).results;
  const one = async <T>(sql: string, ...v: unknown[]) => (await all<T>(sql, ...v))[0];
  const gameDay = `date(ended_at / 1000 + ${shift}, 'unixepoch')`;
  // who was active on which day: a day with progress on it, or an online game
  const ACTS = `SELECT sub, day FROM (${DAILY}) WHERE day BETWEEN ?1 AND ?2
    UNION SELECT white_sub, ${gameDay} FROM games WHERE white_sub IS NOT NULL AND ended_at >= ?3
    UNION SELECT black_sub, ${gameDay} FROM games WHERE black_sub IS NOT NULL AND ended_at >= ?3`;

  const [owner, totals, active, learnt, played, joined, span, answers, people, tcs, results, reasons, hours, recent, lessons, themes, levels, reports, clubs, social] = await Promise.all([
    one<{ name: string; avatar: string }>(`SELECT ${NAME} AS name, ${AVATAR} AS avatar FROM players p WHERE sub = ?`, me),
    one<Record<string, number>>(
      `SELECT COUNT(*) AS accounts, COALESCE(SUM(p.sub IS NOT NULL), 0) AS profiles, COALESCE(SUM(p.last_seen > ?1), 0) AS online,
         COALESCE(SUM(${SEEN} > ?2), 0) AS day, COALESCE(SUM(${SEEN} > ?3), 0) AS week, COALESCE(SUM(${SEEN} > ?4), 0) AS month
       FROM (${EVERYONE}) x LEFT JOIN players p ON p.sub = x.sub LEFT JOIN sync s ON s.sub = x.sub`, now - ONLINE_MS, now - DAY, now - 7 * DAY, now - 30 * DAY),
    all<{ day: string; n: number }>(`SELECT day, COUNT(DISTINCT sub) AS n FROM (${ACTS}) GROUP BY day`, from, today, since),
    all<{ day: string; lessons: number; puzzles: number }>(`SELECT day, SUM(lessons) AS lessons, SUM(puzzles) AS puzzles FROM (${DAILY}) WHERE day BETWEEN ? AND ? GROUP BY day`, before, today),
    all<{ day: string; n: number }>(`SELECT ${gameDay} AS day, COUNT(*) AS n FROM games WHERE ended_at >= ? GROUP BY day`, sinceBefore),
    all<{ day: string; n: number }>(`SELECT date(${JOINED} / 1000 + ${shift}, 'unixepoch') AS day, COUNT(*) AS n FROM (${EVERYONE}) x LEFT JOIN players p ON p.sub = x.sub LEFT JOIN sync s ON s.sub = x.sub WHERE ${JOINED} >= ? GROUP BY day`, sinceBefore),
    one<{ now: number; prev: number; kept: number }>(
      `SELECT COALESCE(SUM(a), 0) AS now, COALESCE(SUM(b), 0) AS prev, COALESCE(SUM(a AND b), 0) AS kept FROM (SELECT MAX(day >= ?4) AS a, MAX(day < ?4) AS b FROM (${ACTS}) GROUP BY sub)`, before, today, sinceBefore, from),
    one<{ solved: number; tried: number }>(
      `SELECT COALESCE(SUM(${field('correct')} = 1), 0) AS solved, COUNT(*) AS tried FROM sync s, ${list('puzzleLog')} WHERE substr(${field('at')}, 1, 10) BETWEEN ? AND ? AND ${FIRST_TRY}`, from, today),
    all<Record<string, string | number | null>>(
      `SELECT COALESCE(p.username, '~' || s.rowid) AS id, p.username AS username, ${NAME} AS name, ${AVATAR} AS avatar, ${JOINED} AS joined, ${SEEN} AS seen,
         COALESCE(p.strikes, 0) AS strikes,
         (SELECT COALESCE(SUM(${num('xp')}), 0) FROM ${list('daily')}) AS xp,
         COALESCE(json_array_length(s.data, '$.progress'), 0) AS lessons,
         COALESCE(json_array_length(s.data, '$.puzzleLog'), 0) AS puzzles,
         (SELECT COALESCE(SUM(${field('correct')} = 1), 0) FROM ${list('puzzleLog')}) AS solved,
         MIN(MAX(COALESCE(CAST(json_extract(s.data, '$.streak.current') AS INTEGER), 0), 0), 10000) AS streak, json_extract(s.data, '$.streak.lastActiveDate') AS lastDay,
         (SELECT CAST(ROUND(MAX(rating)) AS INTEGER) FROM ratings r WHERE r.sub = x.sub AND r.games > 0) AS rating,
         (SELECT COUNT(*) FROM games g WHERE g.white_sub = x.sub OR g.black_sub = x.sub) AS games
       FROM (${EVERYONE}) x LEFT JOIN players p ON p.sub = x.sub LEFT JOIN sync s ON s.sub = x.sub ORDER BY seen DESC LIMIT 500`),
    all<{ base: number; inc: number; n: number }>('SELECT tc_base AS base, tc_inc AS inc, COUNT(*) AS n FROM games WHERE ended_at >= ? GROUP BY tc_base, tc_inc', since),
    all<{ k: string; n: number }>('SELECT result AS k, COUNT(*) AS n FROM games WHERE ended_at >= ? GROUP BY result', since),
    all<{ k: string; n: number }>('SELECT reason AS k, COUNT(*) AS n FROM games WHERE ended_at >= ? GROUP BY reason ORDER BY n DESC', since),
    all<{ h: number; n: number }>(`SELECT CAST(strftime('%H', started_at / 1000 + ${shift}, 'unixepoch') AS INTEGER) AS h, COUNT(*) AS n FROM games WHERE ended_at >= ? GROUP BY h`, since),
    all<Record<string, string | number>>('SELECT id, white_username AS white, black_username AS black, tc_base AS base, tc_inc AS inc, result, reason, plies, rated, ended_at AS at FROM games ORDER BY ended_at DESC LIMIT 10'),
    all<{ id: string; n: number; mistakes: number; perfect: number }>(
      `SELECT ${field('lessonId')} AS id, COUNT(*) AS n, AVG(${num('mistakes')}) AS mistakes, AVG(${field('perfect')} = 1) AS perfect FROM sync s, ${list('progress')}
       WHERE ${field('lessonId')} GLOB 'L*-U*' AND length(${field('lessonId')}) < 16 GROUP BY id ORDER BY n DESC, id LIMIT 300`),
    all<{ id: string; n: number; solved: number }>(
      `SELECT t.value AS id, COUNT(*) AS n, SUM(${field('correct')} = 1) AS solved FROM sync s, ${list('puzzleLog')},
         json_each(CASE WHEN e.type = 'object' AND json_type(e.value, '$.themes') = 'array' THEN json_extract(e.value, '$.themes') ELSE '[]' END) t
       WHERE t.type = 'text' AND length(t.value) < 24 AND substr(${field('at')}, 1, 10) BETWEEN ? AND ? AND ${FIRST_TRY} GROUP BY t.value ORDER BY n DESC LIMIT 60`, from, today),
    all<{ level: number; n: number }>("SELECT CAST(json_extract(data, '$.profile.startLevel') AS INTEGER) AS level, COUNT(*) AS n FROM sync GROUP BY level"),
    all<Record<string, string | number | null>>(
      `SELECT r.id AS id, r.reason AS reason, r.note AS note, r.game_id AS game, r.created_at AS at, COALESCE(a.username, '') AS reporter, COALESCE(b.username, '') AS reported,
         (SELECT COUNT(*) FROM reports z WHERE z.reported = r.reported) AS total
       FROM reports r LEFT JOIN players a ON a.sub = r.reporter LEFT JOIN players b ON b.sub = r.reported ORDER BY r.id DESC LIMIT 50`),
    all<Record<string, string | number>>(
      `SELECT c.id AS id, c.name AS name, c.private AS private, (SELECT COUNT(*) FROM club_members m WHERE m.club_id = c.id) AS members, (SELECT COUNT(*) FROM club_posts x WHERE x.club_id = c.id) AS posts
       FROM clubs c ORDER BY members DESC, c.name LIMIT 10`),
    one<Record<string, number>>(
      `SELECT (SELECT COUNT(*) FROM friendships WHERE status = 'accepted') AS friends, (SELECT COUNT(*) FROM friendships WHERE status = 'pending') AS requests, (SELECT COUNT(*) FROM clubs) AS clubs,
         (SELECT COUNT(*) FROM club_posts) AS messages, (SELECT COUNT(*) FROM races) AS races, (SELECT COUNT(*) FROM live_games) AS live, (SELECT COUNT(*) FROM reports WHERE created_at >= ?1) AS reports,
         (SELECT COUNT(*) FROM games) AS games, (SELECT COALESCE(SUM(n), 0) FROM events_daily WHERE name = 'app_open' AND day >= ?2) AS opens`, since, from),
  ]);

  const speeds: Record<string, number> = {};
  for (const g of tcs) speeds[speedOf(g)] = (speeds[speedOf(g)] ?? 0) + g.n;
  const at = new Map<string, { active: number; lessons: number; puzzles: number; games: number; joined: number }>();
  const cell = (d: string) => at.get(d) ?? at.set(d, { active: 0, lessons: 0, puzzles: 0, games: 0, joined: 0 }).get(d)!;
  for (const r of active) cell(r.day).active = r.n;
  for (const r of learnt) Object.assign(cell(r.day), { lessons: r.lessons, puzzles: r.puzzles });
  for (const r of played) cell(r.day).games = r.n;
  for (const r of joined) cell(r.day).joined = r.n;
  const series = Array.from({ length: days }, (_, i) => { const day = dayOf(now - (days - 1 - i) * DAY); return { day, ...cell(day) }; });
  const previous = { active: span.prev, lessons: 0, puzzles: 0, games: 0, joined: 0 };
  for (const [d, c] of at) if (d < from) { previous.lessons += c.lessons; previous.puzzles += c.puzzles; previous.games += c.games; previous.joined += c.joined; }
  const yesterday = dayOf(now - 2 * DAY); // a player's own day can be one behind the owner's
  return {
    at: now, days, owner: owner ?? { name: '', avatar: '' }, totals: { ...totals, ...social }, series, previous, active: span.now, kept: span.kept, answers,
    players: people.map(({ lastDay, ...p }) => ({ ...p, streak: isDay(lastDay) && lastDay >= yesterday ? p.streak : 0 })),
    speeds, results, reasons, hours, recent, lessons, themes, levels, reports, clubs,
  };
}

async function onePlayer(env: Env, id: string): Promise<Response> {
  const byName = /^[a-z0-9_]{3,20}$/.test(id);
  if (!byName && !/^~\d{1,15}$/.test(id)) return reply({ error: 'invalid' }, 400);
  const who = await env.DB.prepare(byName ? 'SELECT sub FROM players WHERE username = ?' : 'SELECT sub FROM sync WHERE rowid = ?').bind(byName ? id : Number(id.slice(1))).first<{ sub: string }>();
  if (!who) return reply({ error: 'notFound' }, 404);
  const all = async <T>(sql: string, ...v: unknown[]) => (await env.DB.prepare(sql).bind(...v).all<T>()).results;
  const [p, copy, ratings, games, record, social, clubs] = await Promise.all([
    env.DB.prepare(`SELECT p.username AS username, ${NAME} AS name, ${AVATAR} AS avatar, p.created_at AS joined, p.last_seen AS seen, p.strikes AS strikes, p.rated_ban_until AS ban FROM players p WHERE sub = ?`).bind(who.sub).first<Record<string, string | number>>(),
    env.DB.prepare('SELECT data, updated_at, created_at FROM sync WHERE sub = ?').bind(who.sub).first<{ data: string; updated_at: number; created_at: number }>(),
    all('SELECT speed, CAST(ROUND(rating) AS INTEGER) AS rating, games FROM ratings WHERE sub = ? AND games > 0 ORDER BY games DESC', who.sub),
    all("SELECT id, white_username AS white, black_username AS black, tc_base AS base, tc_inc AS inc, result, reason, plies, rated, ended_at AS at, white_sub = ?1 AS asWhite FROM games WHERE white_sub = ?1 OR black_sub = ?1 ORDER BY ended_at DESC LIMIT 10", who.sub),
    env.DB.prepare("SELECT COUNT(*) AS games, COALESCE(SUM((result = '1-0' AND white_sub = ?1) OR (result = '0-1' AND black_sub = ?1)), 0) AS won, COALESCE(SUM(result = '1/2-1/2'), 0) AS drawn FROM games WHERE white_sub = ?1 OR black_sub = ?1").bind(who.sub).first<Record<string, number>>(),
    env.DB.prepare("SELECT (SELECT COUNT(*) FROM friendships WHERE status = 'accepted' AND (low = ?1 OR high = ?1)) AS friends, (SELECT COUNT(*) FROM reports WHERE reported = ?1) AS reports").bind(who.sub).first<Record<string, number>>(),
    all<{ name: string }>('SELECT c.name AS name FROM club_members m JOIN clubs c ON c.id = m.club_id WHERE m.sub = ? ORDER BY c.name', who.sub),
  ]);
  const data = (copy ? JSON.parse(copy.data) : {}) as Record<string, unknown>;
  const rows = (k: string) => (Array.isArray(data[k]) ? (data[k] as unknown[]).filter((x): x is Record<string, unknown> => typeof x === 'object' && x !== null) : []);
  const streak = (data.streak ?? {}) as Record<string, unknown>;
  const themes = new Map<string, { n: number; solved: number }>();
  for (const a of rows('puzzleLog')) for (const t of Array.isArray(a.themes) ? a.themes : []) {
    if (typeof t !== 'string' || t.length > 23) continue;
    const c = themes.get(t) ?? { n: 0, solved: 0 };
    themes.set(t, { n: c.n + 1, solved: c.solved + (a.correct === true ? 1 : 0) });
  }
  // first tries only: not review replays, hints or shown answers
  const log = rows('puzzleLog').filter((a) => !a.review && a.outcome !== 'assisted' && a.outcome !== 'revealed');
  return reply({
    id, username: p?.username ?? null, name: p?.name ?? '', avatar: p?.avatar ?? '', joined: copy?.created_at ?? p?.joined ?? 0, seen: Math.max(Number(p?.seen ?? 0), copy?.updated_at ?? 0), strikes: p?.strikes ?? 0, ban: p?.ban ?? 0,
    daily: rows('daily').filter((d) => isDay(d.date)).sort((a, b) => (String(a.date) < String(b.date) ? -1 : 1)).slice(-400).map((d) => ({ day: d.date, xp: n0(d.xp), lessons: n0(d.lessons), puzzles: n0(d.puzzles) })),
    streak: n0(streak.current), best: n0(streak.best), stamps: rows('badges').length, puzzles: log.length, solved: log.filter((a) => a.correct === true).length,
    lessons: rows('progress').filter((r) => typeof r.lessonId === 'string' && r.lessonId.length < 16).sort((a, b) => (String(a.completedAt) < String(b.completedAt) ? 1 : -1)).map((r) => ({ id: r.lessonId, mistakes: n0(r.mistakes) })).slice(0, 200),
    themes: [...themes].map(([t, c]) => ({ id: t, ...c })).sort((a, b) => b.n - a.n).slice(0, 40),
    ratings, games, record, ...social, clubs: clubs.map((c) => c.name),
  });
}
