// POST /api/live/new        -> create a game, returns {id}; the invite link is /g/<id>
// GET  /api/live/<id>/ws    -> WebSocket for one game
// Checks who you are, then hands the request to the shatranj-live Worker (service binding LIVE). Browsers never reach that Worker
// directly, and anything they put in an x-* header is dropped here, so the Worker can trust the identity headers it gets.
import { readSession, reply, sameOrigin, type AuthEnv } from '../../_lib/auth';
import { isAllowedTc } from '../../../src/live/game';

interface Env extends AuthEnv {
  LIVE?: { fetch(input: string, init?: RequestInit): Promise<Response> };
}
interface Ctx {
  request: Request;
  env: Env;
  params: { path?: string | string[] };
}
interface PlayerRow {
  username: string;
  display_name: string;
  avatar: string;
}

const randomId = (n = 12): string => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join('');
/** An icon name goes through as it is; a photo is fetched by the browser from /api/avatar/<username>. */
const avatarFor = (p: PlayerRow): string => (p.avatar.startsWith('data:') ? `/api/avatar/${p.username}` : p.avatar);

export async function onRequest({ request, env, params }: Ctx): Promise<Response> {
  if (!env.LIVE) return reply({ error: 'off' }, 503);
  if (!sameOrigin(request) && request.method !== 'GET') return reply({ error: 'origin' }, 403);
  const sub = await readSession(request, env.SESSION_SECRET);
  if (!sub) return reply({ error: 'unauthorized' }, 401);
  const p = await env.DB.prepare('SELECT username, display_name, avatar FROM players WHERE sub = ?').bind(sub).first<PlayerRow>();
  if (!p) return reply({ error: 'noUsername' }, 403);
  const headers = new Headers({ 'x-sub': sub, 'x-username': p.username, 'x-name': encodeURIComponent(p.display_name), 'x-avatar': avatarFor(p) });
  const path = ([] as string[]).concat(params.path ?? []);

  if (request.method === 'POST' && path.length === 1 && path[0] === 'new') {
    let b: { base?: unknown; inc?: unknown; side?: unknown };
    try {
      b = (await request.json()) as typeof b;
    } catch {
      return reply({ error: 'invalid' }, 400);
    }
    if (!isAllowedTc(b.base, b.inc)) return reply({ error: 'timeControl' }, 400);
    const id = randomId();
    const side = b.side === 'w' || b.side === 'b' ? b.side : 'random';
    const res = await env.LIVE.fetch(`https://live/game/${id}/create`, { method: 'POST', headers, body: JSON.stringify({ id, base: b.base, inc: b.inc, side }) });
    return res.ok ? reply({ id }) : reply({ error: 'create' }, 502);
  }

  if (request.method === 'GET' && path.length === 2 && path[1] === 'ws' && /^[a-z0-9]{8,24}$/.test(path[0])) {
    // A WebSocket is not covered by the browser's same-origin rule, so check where it came from. (The plain GET pre-flight sends no Origin and changes nothing.)
    if (request.headers.get('upgrade') === 'websocket' && request.headers.get('Origin') !== new URL(request.url).origin) return reply({ error: 'origin' }, 403);
    for (const h of ['upgrade', 'connection', 'sec-websocket-key', 'sec-websocket-version']) {
      const v = request.headers.get(h);
      if (v) headers.set(h, v);
    }
    return env.LIVE.fetch(`https://live/game/${path[0]}/ws`, { headers });
  }
  return reply({ error: 'notFound' }, 404);
}
