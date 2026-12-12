// GET /api/games -> your daily games that are still being played, newest move first, with whose move it is.
import { readSession, reply, type AuthEnv } from '../_lib/auth';

export async function onRequestGet({ request, env }: { request: Request; env: AuthEnv }): Promise<Response> {
  const sub = await readSession(request, env.SESSION_SECRET);
  if (!sub) return reply({ error: 'unauthorized' }, 401);
  const rows = (
    await env.DB.prepare('SELECT id, white, white_name, black_name, tc_base, turn FROM live_games WHERE white = ? OR black = ? ORDER BY updated_at DESC LIMIT 30')
      .bind(sub, sub)
      .all<{ id: string; white: string; white_name: string; black_name: string; tc_base: number; turn: string }>()
  ).results;
  return reply({
    games: rows.map((r) => {
      const white = r.white === sub;
      return { id: r.id, opponent: white ? r.black_name : r.white_name, yourMove: (r.turn === 'w') === white, days: Math.round(r.tc_base / 86400) };
    }),
  });
}
