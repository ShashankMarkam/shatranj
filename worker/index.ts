// Shatranj live games: one Durable Object per game, talking to both players over WebSockets, plus one Lobby for quick pairing.
// The rules live in src/live/game.ts; this file only stores the state, sends it, and wakes up for clocks.
// Reachable only through the Pages site's service binding (workers_dev is off), which checks the player's session first.
import type { D1Like } from '../functions/_lib/auth';
import { loadRating, saveRating } from '../functions/_lib/ratings';
import { takeback, abort, applyMove, declineDraw, isAllowedTc, isChatPhrase, isDaily, turnOf, join, newGame, nextWake, offerDraw, pgn, resign, roleOf, speedOf, tick, view, type Color, type GameState, type Seat } from '../src/live/game';
import { provisional, ratingFromHeader, rateGame, stakes } from '../src/live/glicko';
import { LobbyCore } from '../src/live/lobby';

interface Env {
  GAME: DurableObjectNamespace;
  LOBBY: DurableObjectNamespace;
  DB: D1Like;
}

const KEEP_MS = 10 * 60_000; // a finished game stays in memory this long, for rematches and late reconnects
const STRIKES_FOR_BAN = 3;
const BAN_MS = 60 * 60_000; // an hour without rated games
const RETRY_MS = 60_000; // first wait before trying again to save a finished game
const s0 = (s: GameState): string => `game=${s.id}`; // what a log line may say: the game, never a player
const ID = /^[a-z0-9]{8,24}$/;
const randomId = (n = 12): string => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join('');
const idHeaders = (s: Seat) => ({ 'x-sub': s.sub, 'x-username': s.username, 'x-name': encodeURIComponent(s.displayName), 'x-avatar': s.avatar, 'x-flair': s.flair ?? '' });

function seatFrom(request: Request): Seat | null {
  const sub = request.headers.get('x-sub');
  const username = request.headers.get('x-username');
  if (!sub || !username) return null;
  return { sub, username, displayName: decodeURIComponent(request.headers.get('x-name') ?? ''), avatar: request.headers.get('x-avatar') ?? '', flair: request.headers.get('x-flair') ?? '' };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const [, kind, id, action] = new URL(request.url).pathname.split('/');
    if (kind === 'lobby' && id === 'seek') return env.LOBBY.get(env.LOBBY.idFromName(request.headers.get('x-room') ?? 'main')).fetch('https://lobby/seek', { method: 'POST', headers: request.headers, body: await request.text() });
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
  private async commit(state: GameState, now: number): Promise<void> {
    // a database hiccup must never lose the move that ended the game: without new ratings the result is still saved
    const s = state.status === 'ended' ? await this.settle(state, now).catch((e: unknown) => (console.error('rating update failed', s0(state), e), state)) : state;
    await this.ctx.storage.put('g', s);
    await this.track(s);
    const msg = JSON.stringify({ t: 'state', g: view(s, now) });
    for (const ws of this.ctx.getWebSockets()) ws.send(msg);
    if (s.status === 'ended') {
      await this.ctx.storage.setAlarm((await this.keep(s)) ? (s.endedAt ?? now) + KEEP_MS : now + RETRY_MS);
    } else {
      const w = nextWake(s, now);
      if (w !== null) await this.ctx.storage.setAlarm(w);
      await this.setStakes(s, now);
    }
  }

  /** What the result is worth, once, when a rated game starts. The state is read again after the ratings, so a move made meanwhile is kept. */
  private async setStakes(s: GameState, now: number): Promise<void> {
    if (!s.rated || s.stakes || s.status !== 'playing' || !s.white || !s.black) return;
    try {
      const speed = speedOf(s.tc);
      const [w, b] = await Promise.all([loadRating(this.env.DB, s.white.sub, speed), loadRating(this.env.DB, s.black.sub, speed)]);
      const cur = await this.load();
      if (!cur || cur.stakes || cur.status !== 'playing') return;
      const next = { ...cur, stakes: stakes(w, b) };
      await this.ctx.storage.put('g', next);
      const msg = JSON.stringify({ t: 'state', g: view(next, now) });
      for (const ws of this.ctx.getWebSockets()) ws.send(msg);
    } catch { /* the game goes on without the preview */ }
  }

  /** A daily game is listed for both players (Play > Your games, and the bell) until it ends. A failure here must never stop the game. */
  private async track(s: GameState): Promise<void> {
    if (!isDaily(s.tc) || !s.white || !s.black) return;
    try {
      const db = this.env.DB;
      if (s.status === 'ended') await db.prepare('DELETE FROM live_games WHERE id = ?').bind(s.id).run();
      else await db.prepare('INSERT INTO live_games (id, white, black, white_name, black_name, tc_base, turn, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET turn = excluded.turn, updated_at = excluded.updated_at').bind(s.id, s.white.sub, s.black.sub, s.white.username, s.black.username, s.tc.base, turnOf(s), Date.now()).run();
    } catch { /* the list is a convenience */ }
  }

  /** A rated game that finished with a result changes both ratings, once. Running out of time counts a strike against the loser. */
  private async settle(s: GameState, now: number): Promise<GameState> {
    if (!s.rated || s.result === null || !s.white || !s.black || (await this.ctx.storage.get<boolean>('settled'))) return s;
    await this.ctx.storage.put('settled', true);
    const db = this.env.DB;
    const speed = speedOf(s.tc);
    const [w, b] = await Promise.all([loadRating(db, s.white.sub, speed), loadRating(db, s.black.sub, speed)]);
    const next = rateGame(s.result, w, b);
    await Promise.all([saveRating(db, s.white.sub, speed, next.w, now), saveRating(db, s.black.sub, speed, next.b, now)]);
    if (s.reason === 'timeout') {
      const loser = s.result === '1-0' ? s.black : s.white;
      await db.prepare('UPDATE players SET strikes = strikes + 1 WHERE sub = ?').bind(loser.sub).run();
      await db.prepare('UPDATE players SET rated_ban_until = ?, strikes = 0 WHERE sub = ? AND strikes >= ?').bind(now + BAN_MS, loser.sub, STRIKES_FOR_BAN).run();
    }
    const r = (x: number) => Math.round(x);
    return {
      ...s,
      white: { ...s.white, rating: r(next.w.rating), prov: provisional(next.w.rd) },
      black: { ...s.black, rating: r(next.b.rating), prov: provisional(next.b.rd) },
      ratingChange: { w: { from: r(w.rating), to: r(next.w.rating) }, b: { from: r(b.rating), to: r(next.b.rating) } },
    };
  }

  /** Archive the game. False when the database did not take it: the game then stays here and is tried again. */
  private async keep(s: GameState): Promise<boolean> {
    try {
      await this.archive(s);
      return true;
    } catch (e) {
      console.error('saving a finished game failed', s0(s), e);
      return false;
    }
  }

  /** A finished game with a result is kept permanently. Aborted starts are not. */
  private async archive(s: GameState): Promise<void> {
    if (s.result === null || !s.white || !s.black || (await this.ctx.storage.get<boolean>('archived'))) return;
    await this.env.DB.prepare(
      'INSERT OR IGNORE INTO games (id, white_sub, black_sub, white_username, black_username, white_name, black_name, tc_base, tc_inc, result, reason, pgn, plies, started_at, ended_at, rated, rating_change) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    )
      .bind(s.id, s.white.sub, s.black.sub, s.white.username, s.black.username, s.white.displayName, s.black.displayName, s.tc.base, s.tc.inc, s.result, s.reason, pgn(s), s.moves.length, s.startedAt ?? s.createdAt, s.endedAt ?? Date.now(), s.rated ? 1 : 0, s.ratingChange ? JSON.stringify(s.ratingChange) : null)
      .run();
    await this.ctx.storage.put('archived', true);
  }

  async fetch(request: Request): Promise<Response> {
    const action = new URL(request.url).pathname.slice(1);
    const seat = seatFrom(request);
    if (!seat) return new Response('no player', { status: 400 });
    const now = Date.now();
    const ratings = request.headers.get('x-ratings');

    if (action === 'create' && request.method === 'POST') {
      if (await this.load()) return new Response('exists', { status: 409 });
      const b = JSON.parse(await request.text()) as { id?: string; base?: number; inc?: number; side?: string; rated?: boolean; opponent?: Seat; creatorRating?: { rating: number; prov: boolean } };
      if (!b.id || !isAllowedTc(b.base, b.inc)) return new Response('bad request', { status: 400 });
      const tc = { base: b.base as number, inc: b.inc as number };
      const side: Color = b.side === 'w' || b.side === 'b' ? b.side : crypto.getRandomValues(new Uint8Array(1))[0] % 2 ? 'w' : 'b';
      let s = newGame(b.id, tc, { ...seat, ...(b.creatorRating ?? ratingFromHeader(ratings, speedOf(tc))) }, side, now, b.rated === true);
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
      const joined = join(tick(loaded, now), { ...seat, ...ratingFromHeader(ratings, speedOf(loaded.tc)) }, now);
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
    let m: { t?: string; uci?: string; k?: unknown };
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
    if (m.t === 'chat') return this.chat(s, sub, m.k);
    const r =
      m.t === 'move' && typeof m.uci === 'string' ? applyMove(s, sub, m.uci, now)
      : m.t === 'resign' ? resign(s, sub, now)
      : m.t === 'abort' ? abort(s, sub, now)
      : m.t === 'draw' ? offerDraw(s, sub, now)
      : m.t === 'takeback' ? takeback(s, sub, now)
      : m.t === 'decline' ? declineDraw(s, sub)
      : null;
    if (!r) return;
    if (!r.ok) ws.send(JSON.stringify({ t: 'error', error: r.error }));
    if (r.state !== loaded) await this.commit(r.state, now);
  }

  private lastChat = new Map<string, number>();
  /** A friendly phrase from one player to both. At most one a second, and nothing passes between a blocked pair. */
  private async chat(s: GameState, sub: string, k: unknown): Promise<void> {
    const c = roleOf(s, sub);
    const now = Date.now();
    if (!c || !s.white || !s.black || !isChatPhrase(k) || now - (this.lastChat.get(sub) ?? 0) < 1000) return;
    this.lastChat.set(sub, now);
    const blocked = await this.env.DB.prepare('SELECT 1 AS x FROM blocks WHERE (blocker = ? AND blocked = ?) OR (blocker = ? AND blocked = ?)').bind(s.white.sub, s.black.sub, s.black.sub, s.white.sub).first();
    if (blocked) return;
    const msg = JSON.stringify({ t: 'chat', c, k });
    for (const w of this.ctx.getWebSockets()) w.send(msg);
  }

  /** Both players asking for a rematch starts a new game with the colours swapped, rated or not like the first. */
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
      headers: idHeaders(host),
      body: JSON.stringify({ id, base: s.tc.base, inc: s.tc.inc, side: 'w', rated: s.rated, opponent: s.white, creatorRating: { rating: host.rating ?? 1500, prov: host.prov ?? true } }),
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
      // never throw away a game the database has not taken yet; wait longer each time, up to an hour
      if (!(await this.keep(s))) {
        const failed = (await this.ctx.storage.get<number>('retries')) ?? 0;
        await this.ctx.storage.put('retries', failed + 1);
        await this.ctx.storage.setAlarm(now + Math.min(RETRY_MS * 2 ** failed, 60 * 60_000));
        return;
      }
      for (const ws of this.ctx.getWebSockets()) ws.close(1000, 'game over');
      await this.ctx.storage.deleteAll();
    }
  }
}

/** One room where quick-pairing players wait. All the logic is in LobbyCore; this only wires it to the game objects and the database. */
export class Lobby {
  private core: LobbyCore;
  constructor(_ctx: DurableObjectState, env: Env) {
    this.core = new LobbyCore({
      newId: randomId,
      coin: () => crypto.getRandomValues(new Uint8Array(1))[0] % 2 === 0,
      blockedAmong: async (subs) => {
        const q = subs.map(() => '?').join(',');
        const rows = (await env.DB.prepare(`SELECT blocker, blocked FROM blocks WHERE blocker IN (${q}) AND blocked IN (${q})`).bind(...subs, ...subs).all<{ blocker: string; blocked: string }>()).results;
        return new Set(rows.flatMap((r) => [`${r.blocker}|${r.blocked}`, `${r.blocked}|${r.blocker}`]));
      },
      create: async (id, a, b, side, base, inc, rated) =>
        (
          await env.GAME.get(env.GAME.idFromName(id)).fetch('https://game/create', {
            method: 'POST',
            headers: idHeaders(a),
            body: JSON.stringify({ id, base, inc, side, rated, opponent: b, creatorRating: { rating: a.rating ?? 1500, prov: a.prov ?? true } }),
          })
        ).ok,
    });
  }

  async fetch(request: Request): Promise<Response> {
    const seat = seatFrom(request);
    if (!seat) return new Response('no player', { status: 400 });
    const b = JSON.parse(await request.text()) as { base?: number; inc?: number; rated?: boolean; cancel?: boolean };
    if (b.cancel) {
      this.core.cancel(seat.sub);
      return Response.json({ status: 'cancelled' });
    }
    if (!isAllowedTc(b.base, b.inc) || (b.base as number) >= 86400) return new Response('bad request', { status: 400 });
    const tc = { base: b.base as number, inc: b.inc as number };
    const r = ratingFromHeader(request.headers.get('x-ratings'), speedOf(tc));
    return Response.json(await this.core.seek({ seat: { ...seat, ...r }, base: tc.base, inc: tc.inc, rated: b.rated === true, rating: r.rating }, Date.now()));
  }
}
