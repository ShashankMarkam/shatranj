// Shatranj live games: one Durable Object per game, talking to both players over WebSockets, plus one Lobby for quick pairing.
// The rules live in src/live/game.ts; this file only stores the state, sends it, and wakes up for clocks.
// Reachable only through the Pages site's service binding (workers_dev is off), which checks the player's session first.
import { validGameAccount, type D1Like } from '../functions/_lib/auth';
import { loadRating, settleRating } from '../functions/_lib/ratings';
import { takeback, abort, applyMove, declineDraw, isAllowedTc, isChatPhrase, isDaily, turnOf, join, declineInvite, newGame, nextWake, offerDraw, pgn, resign, roleOf, speedOf, tick, view, type Color, type GameState, type Seat } from '../src/live/game';
import { provisional, ratingFromHeader, stakes } from '../src/live/glicko';
import { LobbyCore } from '../src/live/lobby';

interface Env {
  GAME: DurableObjectNamespace;
  LOBBY: DurableObjectNamespace;
  DB: D1Like;
}

const KEEP_MS = 10 * 60_000; // a finished game stays in memory this long, for rematches and late reconnects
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

  private serialTail: Promise<unknown> = Promise.resolve();
  private serialized<T>(fn:()=>Promise<T>):Promise<T> { const run=this.serialTail.then(fn,fn); this.serialTail=run.catch(()=>undefined); return run; }
  private load = () => this.ctx.storage.get<GameState>('g');

  /** Note which live game both players are in. Never stops the game if it fails. */
  private async seatPlayers(s: GameState, now: number): Promise<void> {
    if (s.status !== 'playing' || s.moves.length > 0 || isDaily(s.tc) || !s.white || !s.black) return;
    try {
      for (const p of [s.white, s.black]) await this.env.DB.prepare('INSERT INTO live_seats (sub, game_id, at) VALUES (?, ?, ?) ON CONFLICT(sub) DO UPDATE SET game_id = excluded.game_id, at = excluded.at').bind(p.sub, s.id, now).run();
    } catch { /* only the double-game check misses it */ }
  }

  /** Is this player already playing some other live game? */
  private async busy(sub: string, id: string): Promise<boolean> {
    const r = await this.env.DB.prepare('SELECT game_id FROM live_seats WHERE sub = ?').bind(sub).first<{ game_id: string }>();
    if (!r || r.game_id === id) return false;
    return ((await (await this.env.GAME.get(this.env.GAME.idFromName(r.game_id)).fetch('https://game/status')).json()) as { playing?: boolean }).playing === true;
  }

  /** Save, tell everyone, and set the next alarm. */
  private async commit(state: GameState, now: number): Promise<void> {
    await this.seatPlayers(state, now);
    // a database hiccup must never lose the move that ended the game: without new ratings the result is still saved
    await this.ctx.storage.put('g', state);
    await this.ctx.storage.setAlarm(now + RETRY_MS); // if anything below fails, the game is still woken; replaced when all goes well
    const s = state.status === 'ended' ? await this.settle(state, now).catch((e: unknown) => (console.error('rating update failed', s0(state), e), state)) : state;
    await this.ctx.storage.put('g', s);
    if (s.status !== 'ended') await this.track(s);
    const msg = JSON.stringify({ t: 'state', g: view(s, now) });
    for (const ws of this.ctx.getWebSockets()) { try { ws.send(msg); } catch { /* stale connection */ } }
    if (s.status === 'ended') {
      const kept = await this.keep(s);
      if (kept) await this.track(s);
      await this.ctx.storage.setAlarm(kept ? (s.endedAt ?? now) + KEEP_MS : now + RETRY_MS);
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
      for (const ws of this.ctx.getWebSockets()) { try { ws.send(msg); } catch { /* stale connection */ } }
    } catch { /* the game goes on without the preview */ }
  }

  /** A daily game is listed for both players (Play > Your games, and the bell) until it ends. A failure here must never stop the game. */
  private async track(s: GameState): Promise<void> {
    if (!isDaily(s.tc) || !s.white || !s.black) return;
    try {
      const db = this.env.DB;
      if (s.status === 'ended' || !(await validGameAccount(db,s.white.sub,s.createdAt)) || !(await validGameAccount(db,s.black.sub,s.createdAt))) await db.prepare('DELETE FROM live_games WHERE id = ?').bind(s.id).run();
      else await db.prepare('INSERT INTO live_games (id, white, black, white_name, black_name, tc_base, turn, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET turn = excluded.turn, updated_at = excluded.updated_at').bind(s.id, s.white.sub, s.black.sub, s.white.username, s.black.username, s.tc.base, turnOf(s), Date.now()).run();
    } catch { /* the list is a convenience */ }
  }

  /** Durable idempotent D1 ledger: both rating writes happen atomically in its insert trigger.
   * Normal clock losses are legitimate chess results, not misconduct. */
  private async settle(s: GameState, now: number): Promise<GameState> {
    if (!s.rated || s.result === null || !s.white || !s.black || s.ratingChange) return s;
    // Old deployed objects used a boolean marker. Do not risk rating them twice.
    if (await this.ctx.storage.get<boolean>('settled')) return s;
    if (!(await validGameAccount(this.env.DB,s.white.sub,s.createdAt)) || !(await validGameAccount(this.env.DB,s.black.sub,s.createdAt))) return { ...s, rated: false };
    const result = await settleRating(this.env.DB, s.id, s.white.sub, s.black.sub, speedOf(s.tc), s.result, now,s.createdAt);
    if (!result) return { ...s, rated: false }; // an account was deleted; do not recreate a rating
    return { ...s, white: { ...s.white, rating: result.change.w.to, prov: provisional(result.wrd) },
      black: { ...s.black, rating: result.change.b.to, prov: provisional(result.brd) }, ratingChange: result.change };
  }

  /** Archive the game. False when the database did not take it: the game then stays here and is tried again. */
  private async keep(s: GameState): Promise<boolean> {
    try {
      const settled = await this.settle(s, Date.now());
      if (settled !== s) { await this.ctx.storage.put('g', settled); const msg = JSON.stringify({ t: 'state', g: view(settled, Date.now()) }); for (const ws of this.ctx.getWebSockets()) { try { ws.send(msg); } catch { /* stale connection */ } } }
      await this.archive(settled);
      return true;
    } catch (e) {
      console.error('saving a finished game failed', s0(s), e);
      return false;
    }
  }

  /** A finished game with a result is kept permanently. Aborted starts are not. */
  private async archive(s: GameState): Promise<void> {
    if (s.result === null || !s.white || !s.black || (await this.ctx.storage.get<boolean>('archived'))) return;
    const white = await validGameAccount(this.env.DB,s.white.sub,s.createdAt), black = await validGameAccount(this.env.DB,s.black.sub,s.createdAt);
    if (!white && !black) { await this.ctx.storage.put('archived', true); return; }
    // Keep the opponent's game history without resurrecting the deleted player's identity.
    const anon = (seat: Seat) => ({ ...seat, sub: '', username: 'deleted', displayName: '', avatar: '', flair: '' });
    const archived = { ...s, white: white ? s.white : anon(s.white), black: black ? s.black : anon(s.black) };
    await this.env.DB.prepare(
      'INSERT OR IGNORE INTO games (id, white_sub, black_sub, white_username, black_username, white_name, black_name, tc_base, tc_inc, result, reason, pgn, plies, started_at, ended_at, rated, rating_change) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    )
      .bind(s.id, white ? s.white.sub : null, black ? s.black.sub : null, archived.white.username, archived.black.username, archived.white.displayName, archived.black.displayName, s.tc.base, s.tc.inc, s.result, s.reason, pgn(archived), s.moves.length, s.startedAt ?? s.createdAt, s.endedAt ?? Date.now(), s.rated ? 1 : 0, s.ratingChange ? JSON.stringify(s.ratingChange) : null)
      .run();
    await this.ctx.storage.put('archived', true);
  }

  fetch(request: Request): Promise<Response> {
    if (new URL(request.url).pathname === '/status') return this.load().then((g) => Response.json({ playing: !!g && g.status !== 'ended' && !isDaily(g.tc) }));
    return this.serialized(()=>this.handleFetch(request));
  }
  private async handleFetch(request: Request): Promise<Response> {
    const action = new URL(request.url).pathname.slice(1);
    const seat = seatFrom(request);
    if (!seat) return new Response('no player', { status: 400 });
    const now = Date.now();
    const ratings = request.headers.get('x-ratings');

    if (action === 'create' && request.method === 'POST') {
      if (await this.load()) return new Response('exists', { status: 409 });
      const b = JSON.parse(await request.text()) as { id?: string; base?: number; inc?: number; side?: string; rated?: boolean; opponent?: Seat; invitedSub?: string; creatorRating?: { rating: number; prov: boolean } };
      if (!b.id || !isAllowedTc(b.base, b.inc)) return new Response('bad request', { status: 400 });
      const tc = { base: b.base as number, inc: b.inc as number };
      const side: Color = b.side === 'w' || b.side === 'b' ? b.side : crypto.getRandomValues(new Uint8Array(1))[0] % 2 ? 'w' : 'b';
      let s = newGame(b.id, tc, { ...seat, ...(b.creatorRating ?? ratingFromHeader(ratings, speedOf(tc))) }, side, now, b.rated === true);
      if (b.invitedSub) s = { ...s, invitedSub: b.invitedSub };
      if (b.opponent) {
        const j = join(s, b.opponent, now);
        if (j.ok) s = j.state;
      }
      await this.commit(s, now);
      return Response.json({ id: b.id });
    }

    if (action === 'decline' && request.method === 'POST') {
      const loaded = await this.load();
      if (!loaded) return new Response('gone', { status: 404 });
      const r = declineInvite(loaded, seat.sub, now);
      if (r.ok) await this.commit(r.state, now);
      return new Response(null, { status: r.ok ? 204 : 409 });
    }

    if (action === 'ws') {
      const loaded = await this.load();
      if (!loaded) return new Response('gone', { status: 404 });
      if (!(await validGameAccount(this.env.DB, seat.sub, loaded.createdAt))) return new Response('deleted', { status: 403 });
      if (!roleOf(loaded, seat.sub)) {
        const seated = (loaded.white ?? loaded.black)?.sub;
        if (!isDaily(loaded.tc) && ((await this.busy(seat.sub, loaded.id)) || (seated && (await this.busy(seated, loaded.id))))) return new Response('busy', { status: 423 });
        if (loaded.invitedSub && loaded.invitedSub !== seat.sub) return new Response('private', { status: 409 });
        const opponent = loaded.white ?? loaded.black;
        if (opponent && !(await this.eligible(seat.sub, opponent.sub, loaded.rated, now))) return new Response('not eligible', { status: 403 });
      }
      const current = await this.load();
      if (!current) return new Response('gone', { status: 404 });
      // a flag that fell is saved even when this request only asked whether it may connect
      const ticked = tick(current, now);
      if (ticked !== current) await this.commit(ticked, now);
      const joined = join(ticked, { ...seat, ...ratingFromHeader(ratings, speedOf(loaded.tc)) }, now);
      if (!joined.ok) return new Response('full', { status: 409 });
      // A plain GET (no upgrade) is the browser's pre-flight: 204 means "you may connect", and any other status says why not.
      if (request.headers.get('upgrade') !== 'websocket') return new Response(null, { status: 204 });
      const pair = new WebSocketPair();
      this.ctx.acceptWebSocket(pair[1]);
      pair[1].serializeAttachment({ sub: seat.sub, until: Number(request.headers.get('x-until')) || 0 });
      pair[1].send(JSON.stringify({ t: 'you', c: roleOf(joined.state, seat.sub) }));
      if (joined.state !== ticked) await this.commit(joined.state, now);
      else pair[1].send(JSON.stringify({ t: 'state', g: view(joined.state, now) }));
      return new Response(null, { status: 101, webSocket: pair[0] });
    }
    return new Response('not found', { status: 404 });
  }

  webSocketMessage(ws: WebSocket, data: string | ArrayBuffer): Promise<void> { return this.serialized(()=>this.handleMessage(ws,data)); }
  private async handleMessage(ws: WebSocket, data: string | ArrayBuffer): Promise<void> {
    if (typeof data !== 'string' || data.length > 200) return;
    let m: { t?: string; uci?: string; k?: unknown; ply?: unknown };
    try {
      m = JSON.parse(data);
    } catch {
      return;
    }
    if (!m || typeof m !== 'object') return;
    const { sub, until } = (ws.deserializeAttachment() as { sub?: string; until?: number } | null) ?? {};
    if (until && until * 1000 < Date.now()) { ws.close(1008, 'signed out'); return; }
    const loaded = await this.load();
    if (!sub || !loaded || !roleOf(loaded, sub)) return;
    if (!(await validGameAccount(this.env.DB,sub,loaded.createdAt))) { ws.close(1008,'account unavailable'); return; }
    const now = Date.now();
    const s = tick(loaded, now);
    if (m.t === 'rematch') return this.rematch(s, sub);
    // meant for an earlier position (sent twice, or from a tab that fell behind): show the sender where things stand
    if (typeof m.ply === 'number' && m.ply !== s.moves.length && m.t !== 'chat' && m.t !== 'resign') { ws.send(JSON.stringify({ t: 'state', g: view(s, now) })); return; }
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
    for (const w of this.ctx.getWebSockets()) { try { w.send(msg); } catch { /* stale connection */ } }
  }

  private async eligible(a: string, b: string, rated: boolean, now: number): Promise<boolean> {
    const players = (await this.env.DB.prepare('SELECT sub, rated_ban_until FROM players WHERE sub IN (?, ?)').bind(a, b).all<{ sub: string; rated_ban_until: number }>()).results;
    if (players.length !== 2 || (rated && players.some(p => p.rated_ban_until > now))) return false;
    const blocked = await this.env.DB.prepare('SELECT 1 AS x FROM blocks WHERE (blocker = ? AND blocked = ?) OR (blocker = ? AND blocked = ?)').bind(a,b,b,a).first();
    return !blocked;
  }

  /** Both players asking for a rematch starts a new game with the colours swapped, rated or not like the first. */
  private async rematch(s: GameState, sub: string): Promise<void> {
    if (s.status !== 'ended' || s.result === null || !s.white || !s.black || !roleOf(s, sub)) return;
    if (!(await this.eligible(s.white.sub, s.black.sub, s.rated, Date.now()))) return;
    const existing = await this.ctx.storage.get<string>('rematchId');
    if (existing) { for (const w of this.ctx.getWebSockets()) { try { w.send(JSON.stringify({ t: 'rematch-go', id: existing })); } catch { /* stale connection */ } } return; }
    const asked = ((await this.ctx.storage.get<string[]>('rematch')) ?? []).filter((x) => x !== sub).concat(sub);
    await this.ctx.storage.put('rematch', asked);
    const send = (o: unknown) => this.ctx.getWebSockets().forEach((w) => { try { w.send(JSON.stringify(o)); } catch { /* stale connection */ } });
    if (asked.length < 2) return send({ t: 'rematch', by: sub === s.white.sub ? 'w' : 'b' });
    if (!isDaily(s.tc) && ((await this.busy(s.white.sub, s.id)) || (await this.busy(s.black.sub, s.id)))) return send({ t: 'error', error: 'busy' });
    const pending = await this.ctx.storage.get<string>('rematchPending');
    const id = pending ?? randomId();
    await this.ctx.storage.put('rematchPending', id);
    // names, pictures and ratings as they are now, not as they were when the last game started
    const fresh = async (old: Seat): Promise<Seat> => {
      const p = await this.env.DB.prepare('SELECT username, display_name, avatar, flair FROM players WHERE sub = ?').bind(old.sub).first<{ username: string; display_name: string; avatar: string; flair: string }>();
      if (!p) return old;
      const r = await loadRating(this.env.DB, old.sub, speedOf(s.tc));
      return { sub: old.sub, username: p.username, displayName: p.display_name, avatar: p.avatar.startsWith('data:') ? `/api/avatar/${p.username}` : p.avatar, flair: p.flair, rating: Math.round(r.rating), prov: provisional(r.rd) };
    };
    const host = await fresh(s.black); // the old Black player takes White
    const res = await this.env.GAME.get(this.env.GAME.idFromName(id)).fetch('https://game/create', {
      method: 'POST',
      headers: idHeaders(host),
      body: JSON.stringify({ id, base: s.tc.base, inc: s.tc.inc, side: 'w', rated: s.rated, opponent: await fresh(s.white), creatorRating: { rating: host.rating ?? 1500, prov: host.prov ?? true } }),
    });
    if (res.ok || res.status === 409) { await this.ctx.storage.put('rematchId', id); send({ t: 'rematch-go', id }); }
  }

  alarm(): Promise<void> { return this.serialized(()=>this.handleAlarm()); }
  private async handleAlarm(): Promise<void> {
    const s = await this.load();
    if (!s) return;
    const now = Date.now();
    const t = tick(s, now);
    if (t !== s) return this.commit(t, now);
    // woken with nothing to do (the safety alarm from commit): set the real next one again
    const wake = s.status === 'ended' ? null : nextWake(s, now);
    if (wake !== null) await this.ctx.storage.setAlarm(wake);
    if (s.status === 'ended') {
      // never throw away a game the database has not taken yet; wait longer each time, up to an hour
      if (!(await this.keep(s))) {
        const failed = (await this.ctx.storage.get<number>('retries')) ?? 0;
        await this.ctx.storage.put('retries', failed + 1);
        await this.ctx.storage.setAlarm(now + Math.min(RETRY_MS * 2 ** failed, 60 * 60_000));
        return;
      }
      await this.track(s);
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
      playing: async (id) => ((await (await env.GAME.get(env.GAME.idFromName(id)).fetch('https://game/status')).json()) as { playing?: boolean }).playing === true,
      // written by the game itself when it starts (see commit), so every room and every challenge sees it
      load: async (sub) => { const r = await env.DB.prepare('SELECT game_id, at FROM live_seats WHERE sub = ?').bind(sub).first<{ game_id: string; at: number }>(); return r ? { id: r.game_id, at: r.at } : undefined; },
      drop: (sub, id) => env.DB.prepare('DELETE FROM live_seats WHERE sub = ? AND game_id = ?').bind(sub, id).run(),
      newId: randomId,
      coin: () => crypto.getRandomValues(new Uint8Array(1))[0] % 2 === 0,
      blockedAmong: async (subs) => {
        const rows: { blocker: string; blocked: string }[] = [];
        const here = new Set(subs);
        // in batches: one query may only carry so many values
        for (let i = 0; i < subs.length; i += 50) {
          const part = subs.slice(i, i + 50);
          rows.push(...(await env.DB.prepare(`SELECT blocker, blocked FROM blocks WHERE blocker IN (${part.map(() => '?').join(',')})`).bind(...part).all<{ blocker: string; blocked: string }>()).results);
        }
        return new Set(rows.filter((r) => here.has(r.blocked)).flatMap((r) => [`${r.blocker}|${r.blocked}`, `${r.blocked}|${r.blocker}`]));
      },
      create: async (id, a, b, side, base, inc, rated) => {
        // someone may have been banned or have left since they joined the queue
        const found = (await env.DB.prepare('SELECT rated_ban_until FROM players WHERE sub IN (?, ?)').bind(a.sub, b.sub).all<{ rated_ban_until: number }>()).results;
        if (found.length !== 2 || (rated && found.some((p) => p.rated_ban_until > Date.now()))) return false;
        // someone waiting here may have just started a challenge
        for (const p of [a, b]) {
          const seat = await env.DB.prepare('SELECT game_id FROM live_seats WHERE sub = ?').bind(p.sub).first<{ game_id: string }>();
          if (seat && ((await (await env.GAME.get(env.GAME.idFromName(seat.game_id)).fetch('https://game/status')).json()) as { playing?: boolean }).playing) return false;
        }
        return (
          await env.GAME.get(env.GAME.idFromName(id)).fetch('https://game/create', {
            method: 'POST',
            headers: idHeaders(a),
            body: JSON.stringify({ id, base, inc, side, rated, opponent: b, creatorRating: { rating: a.rating ?? 1500, prov: a.prov ?? true } }),
          })
        ).ok;
      },
    });
  }

  async fetch(request: Request): Promise<Response> {
    const seat = seatFrom(request);
    if (!seat) return new Response('no player', { status: 400 });
    const b = JSON.parse(await request.text()) as { base?: number; inc?: number; rated?: boolean; cancel?: boolean; searchId?: string };
    const searchId = typeof b.searchId === 'string' && b.searchId.length <= 80 ? b.searchId : undefined;
    if (b.cancel) return Response.json(await this.core.cancel(seat.sub, searchId) ?? {status:'cancelled'});
    if (!isAllowedTc(b.base, b.inc) || (b.base as number) >= 86400) return new Response('bad request', { status: 400 });
    const tc = { base: b.base as number, inc: b.inc as number };
    const r = ratingFromHeader(request.headers.get('x-ratings'), speedOf(tc));
    return Response.json(await this.core.seek({ seat: { ...seat, ...r }, base: tc.base, inc: tc.inc, rated: b.rated === true, rating: r.rating, searchId }, Date.now()));
  }
}
