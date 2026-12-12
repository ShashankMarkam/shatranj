// Shatranj live games: one Durable Object per game, talking to both players over WebSockets.
// The rules live in src/live/game.ts; this file only stores the state, sends it, and wakes up for clocks.
// Reachable only through the Pages site's service binding (workers_dev is off), which checks the player's session first.
import type { D1Like } from '../functions/_lib/auth';
import { abort, applyMove, declineDraw, isAllowedTc, join, newGame, nextWake, offerDraw, pgn, resign, roleOf, tick, view, type Color, type GameState, type Seat } from '../src/live/game';

interface Env {
  GAME: DurableObjectNamespace;
  DB: D1Like;
}

const KEEP_MS = 10 * 60_000; // a finished game stays in memory this long, for rematches and late reconnects
const ID = /^[a-z0-9]{8,24}$/;
const randomId = (n = 12): string => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join('');

function seatFrom(request: Request): Seat | null {
  const sub = request.headers.get('x-sub');
  const username = request.headers.get('x-username');
  if (!sub || !username) return null;
  return { sub, username, displayName: decodeURIComponent(request.headers.get('x-name') ?? ''), avatar: request.headers.get('x-avatar') ?? '' };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const [, kind, id, action] = new URL(request.url).pathname.split('/');
    if (kind !== 'game' || !ID.test(id ?? '') || !action) return new Response('not found', { status: 404 });
    const stub = env.GAME.get(env.GAME.idFromName(id));
    return stub.fetch(`https://game/${action}`, { method: request.method, headers: request.headers, body: request.method === 'POST' ? await request.text() : undefined });
  },
};

export class Game {
  private ctx: DurableObjectState;
  private env: Env;
  constructor(ctx: DurableObjectState, env: Env) {
    this.ctx = ctx;
    this.env = env;
  }

  private load = () => this.ctx.storage.get<GameState>('g');

  /** Save, tell everyone, and set the next alarm. */
  private async commit(s: GameState, now: number): Promise<void> {
    await this.ctx.storage.put('g', s);
    const msg = JSON.stringify({ t: 'state', g: view(s, now) });
    for (const ws of this.ctx.getWebSockets()) ws.send(msg);
    if (s.status === 'ended') {
      await this.archive(s);
      await this.ctx.storage.setAlarm((s.endedAt ?? now) + KEEP_MS);
    } else {
      const w = nextWake(s, now);
      if (w !== null) await this.ctx.storage.setAlarm(w);
    }
  }

  /** A finished game with a result is kept permanently. Aborted starts are not. */
  private async archive(s: GameState): Promise<void> {
    if (s.result === null || !s.white || !s.black || (await this.ctx.storage.get<boolean>('archived'))) return;
    await this.env.DB.prepare(
      'INSERT OR IGNORE INTO games (id, white_sub, black_sub, white_username, black_username, white_name, black_name, tc_base, tc_inc, result, reason, pgn, plies, started_at, ended_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    )
      .bind(s.id, s.white.sub, s.black.sub, s.white.username, s.black.username, s.white.displayName, s.black.displayName, s.tc.base, s.tc.inc, s.result, s.reason, pgn(s), s.moves.length, s.startedAt ?? s.createdAt, s.endedAt ?? Date.now())
      .run();
    await this.ctx.storage.put('archived', true);
  }

  async fetch(request: Request): Promise<Response> {
    const action = new URL(request.url).pathname.slice(1);
    const seat = seatFrom(request);
    if (!seat) return new Response('no player', { status: 400 });
    const now = Date.now();

    if (action === 'create' && request.method === 'POST') {
      if (await this.load()) return new Response('exists', { status: 409 });
      const b = JSON.parse(await request.text()) as { id?: string; base?: number; inc?: number; side?: string; opponent?: Seat };
      if (!b.id || !isAllowedTc(b.base, b.inc)) return new Response('bad request', { status: 400 });
      const side: Color = b.side === 'w' || b.side === 'b' ? b.side : crypto.getRandomValues(new Uint8Array(1))[0] % 2 ? 'w' : 'b';
      let s = newGame(b.id, { base: b.base as number, inc: b.inc as number }, seat, side, now);
      if (b.opponent) {
        const j = join(s, b.opponent, now);
        if (j.ok) s = j.state;
      }
      await this.commit(s, now);
      return Response.json({ id: b.id });
    }

    if (action === 'ws') {
      const loaded = await this.load();
      if (!loaded) return new Response('gone', { status: 404 });
      const joined = join(tick(loaded, now), seat, now);
      if (!joined.ok) return new Response('full', { status: 409 });
      // A plain GET (no upgrade) is the browser's pre-flight: 204 means "you may connect", and any other status says why not.
      if (request.headers.get('upgrade') !== 'websocket') return new Response(null, { status: 204 });
      const pair = new WebSocketPair();
      this.ctx.acceptWebSocket(pair[1]);
      pair[1].serializeAttachment({ sub: seat.sub });
      pair[1].send(JSON.stringify({ t: 'you', c: roleOf(joined.state, seat.sub) }));
      if (joined.state !== loaded) await this.commit(joined.state, now);
      else pair[1].send(JSON.stringify({ t: 'state', g: view(joined.state, now) }));
      return new Response(null, { status: 101, webSocket: pair[0] });
    }
    return new Response('not found', { status: 404 });
  }

  async webSocketMessage(ws: WebSocket, data: string | ArrayBuffer): Promise<void> {
    if (typeof data !== 'string' || data.length > 200) return;
    let m: { t?: string; uci?: string };
    try {
      m = JSON.parse(data);
    } catch {
      return;
    }
    const sub = (ws.deserializeAttachment() as { sub?: string } | null)?.sub;
    const loaded = await this.load();
    if (!sub || !loaded) return;
    const now = Date.now();
    const s = tick(loaded, now);
    if (m.t === 'rematch') return this.rematch(s, sub);
    const r =
      m.t === 'move' && typeof m.uci === 'string' ? applyMove(s, sub, m.uci, now)
      : m.t === 'resign' ? resign(s, sub, now)
      : m.t === 'abort' ? abort(s, sub, now)
      : m.t === 'draw' ? offerDraw(s, sub, now)
      : m.t === 'decline' ? declineDraw(s, sub)
      : null;
    if (!r) return;
    if (!r.ok) ws.send(JSON.stringify({ t: 'error', error: r.error }));
    if (r.state !== loaded) await this.commit(r.state, now);
  }

  /** Both players asking for a rematch starts a new game with the colours swapped. */
  private async rematch(s: GameState, sub: string): Promise<void> {
    if (s.status !== 'ended' || s.result === null || !s.white || !s.black) return;
    const asked = ((await this.ctx.storage.get<string[]>('rematch')) ?? []).filter((x) => x !== sub).concat(sub);
    await this.ctx.storage.put('rematch', asked);
    const send = (o: unknown) => this.ctx.getWebSockets().forEach((w) => w.send(JSON.stringify(o)));
    if (asked.length < 2) return send({ t: 'rematch', by: sub === s.white.sub ? 'w' : 'b' });
    const id = randomId();
    const host = s.black; // the old Black player takes White
    const res = await this.env.GAME.get(this.env.GAME.idFromName(id)).fetch('https://game/create', {
      method: 'POST',
      headers: { 'x-sub': host.sub, 'x-username': host.username, 'x-name': encodeURIComponent(host.displayName), 'x-avatar': host.avatar },
      body: JSON.stringify({ id, base: s.tc.base, inc: s.tc.inc, side: 'w', opponent: s.white }),
    });
    if (res.ok) send({ t: 'rematch-go', id });
  }

  async alarm(): Promise<void> {
    const s = await this.load();
    if (!s) return;
    const now = Date.now();
    const t = tick(s, now);
    if (t !== s) return this.commit(t, now);
    if (s.status === 'ended') {
      for (const ws of this.ctx.getWebSockets()) ws.close(1000, 'game over');
      await this.ctx.storage.deleteAll();
    }
  }
}
