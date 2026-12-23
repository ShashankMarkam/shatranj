// What every club function shares: who may do what, the log, and removing a club or a player from all club tables.
import type { D1Like } from './auth';

// a photo is fetched from /api/avatar/<username>, so it never travels inside a list
export const AVATAR = "CASE WHEN substr(p.avatar, 1, 5) = 'data:' THEN '/api/avatar/' || p.username ELSE p.avatar END AS avatar, p.flair AS flair";

/** '' means not a member. */
export type Role = '' | 'member' | 'coordinator' | 'admin' | 'owner';
const RANK: Record<Role, number> = { '': 0, member: 1, coordinator: 2, admin: 3, owner: 4 };
export const atLeast = (role: Role, need: Role): boolean => RANK[role] >= RANK[need];

export async function roleIn(db: D1Like, club: number, sub: string): Promise<Role> {
  const r = await db.prepare('SELECT c.owner AS owner, m.role AS role FROM clubs c JOIN club_members m ON m.club_id = c.id AND m.sub = ? WHERE c.id = ?').bind(sub, club).first<{ owner: string; role: string }>();
  if (!r) return '';
  return r.owner === sub ? 'owner' : r.role === 'admin' || r.role === 'coordinator' ? r.role : 'member';
}

export const logAction = (db: D1Like, club: number, sub: string, action: string, target: string | null = null): Promise<unknown> =>
  db.prepare('INSERT INTO club_log (club_id, sub, action, target, created_at) VALUES (?, ?, ?, ?, ?)').bind(club, sub, action, target, Date.now()).run();

/** Tell members about a new event through the same feed as announcements. */
export const announceEvent = (db: D1Like, club: number, sub: string, what: string): Promise<unknown> =>
  db.prepare("INSERT INTO club_posts (club_id, sub, kind, body, created_at) VALUES (?, ?, 'event', ?, ?)").bind(club, sub, what, Date.now()).run();

/** Clubs and everything that belongs to them, chosen by a query for their ids. One pass, however many: a request may only make so many queries. */
async function wipe(db: D1Like, ids: string, v: string | number): Promise<void> {
  const run = (sql: string) => { const q = sql.replaceAll('IDS', ids); return db.prepare(q).bind(...Array(q.split('?').length - 1).fill(v)).run(); };
  await run('DELETE FROM club_match_players WHERE match_id IN (SELECT id FROM club_matches WHERE club_a IN (IDS) OR club_b IN (IDS))');
  await run('DELETE FROM club_match_games WHERE match_id IN (SELECT id FROM club_matches WHERE club_a IN (IDS) OR club_b IN (IDS))');
  await run('DELETE FROM club_matches WHERE club_a IN (IDS) OR club_b IN (IDS)');
  await run('DELETE FROM club_arena_games WHERE arena_id IN (SELECT id FROM club_arenas WHERE club_id IN (IDS))');
  await run('DELETE FROM club_arenas WHERE club_id IN (IDS)');
  await run('DELETE FROM club_votes WHERE game_id IN (SELECT id FROM club_vote_games WHERE club_a IN (IDS) OR club_b IN (IDS))');
  await run('DELETE FROM club_vote_games WHERE club_a IN (IDS) OR club_b IN (IDS)');
  for (const t of ['club_members', 'club_requests', 'club_posts', 'club_log']) await run(`DELETE FROM ${t} WHERE club_id IN (IDS)`);
  await run('DELETE FROM clubs WHERE id IN (IDS)');
}

/** Games already played stay in each player's history. */
export const dropClub = (db: D1Like, id: number): Promise<void> => wipe(db, 'SELECT ?', id);

/** Account deletion: clubs you own go with you, and nothing you wrote or did in other clubs stays behind. */
export async function forgetClubPlayer(db: D1Like, sub: string): Promise<void> {
  await wipe(db, 'SELECT id FROM clubs WHERE owner = ?', sub);
  const run = (sql: string, ...v: string[]) => db.prepare(sql).bind(...v).run();
  await run('DELETE FROM club_posts WHERE parent IN (SELECT id FROM club_posts WHERE sub = ? AND kind = \'topic\')', sub);
  for (const t of ['club_members', 'club_requests', 'club_posts', 'club_match_players', 'club_votes']) await run(`DELETE FROM ${t} WHERE sub = ?`, sub);
  await run('DELETE FROM club_log WHERE sub = ? OR target = ?', sub, sub);
}
