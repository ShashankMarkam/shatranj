// The quick-pairing waiting room. Players poll every few seconds; a player who stops polling drops out after STALE_MS.
// Waiting players live in memory (a restart just re-registers them on their next poll); matches made are also saved.
import { findPair, type Seeker } from './pairing';
import type { Seat } from './game';

export interface Seek {
  seat: Seat;
  base: number;
  inc: number;
  rated: boolean;
  rating: number;
  searchId?: string;
}
/** `held`: a game the player was already in, not one this search made. */
export type SeekReply = { status: 'waiting' } | { status: 'matched'; id: string; held?: true };
interface Entry extends Seeker {
  seat: Seat;
  last: number;
  searchId?: string;
}
export interface LobbyDeps {
  /** "a|b" for every pair among these players where either has blocked the other */
  blockedAmong(subs: string[]): Promise<Set<string>>;
  create(id: string, a: Seat, b: Seat, side: 'w' | 'b', base: number, inc: number, rated: boolean): Promise<boolean>;
  newId(): string;
  coin(): boolean;
  /** Is this game still being played? Without it, a match is never held against a new search. */
  playing?(id: string): Promise<boolean>;
  save?(sub: string, m: Match): Promise<void>;
  load?(sub: string): Promise<Match | undefined>;
  drop?(sub: string, id: string): Promise<unknown>;
}
export interface Match { id: string; at: number; searchId?: string }
export const STALE_MS = 8_000;
const MATCH_KEEP_MS = 60_000;

export class LobbyCore {
  private seekers = new Map<string, Entry>();
  private matches = new Map<string, Match>();
  /** The last game made for each player, kept until it ends. */
  private last = new Map<string, Match>();
  private chain: Promise<unknown> = Promise.resolve();
  constructor(private d: LobbyDeps) {}

  private serial<T>(fn: () => Promise<T>): Promise<T> {
    const next = this.chain.then(fn, fn);
    this.chain = next.catch(() => undefined);
    return next;
  }

  cancel(sub: string, searchId?: string): Promise<SeekReply | undefined> {
    return this.serial(async () => { const m=this.matches.get(sub); if(m && m.searchId===searchId) return {status:"matched",id:m.id}; if(this.seekers.get(sub)?.searchId===searchId) this.seekers.delete(sub); });
  }

  seek(s: Seek, now: number): Promise<SeekReply> {
    return this.serial(() => this.seekOne(s, now));
  }

  private async seekOne(s: Seek, now: number): Promise<SeekReply> {
    for (const [k, v] of this.seekers) if (now - v.last > STALE_MS) this.seekers.delete(k);
    for (const [k, m] of this.matches) if (now - m.at > MATCH_KEEP_MS) this.matches.delete(k);
    const sub = s.seat.sub;
    const found = this.matches.get(sub);
    const held = (await this.d.load?.(sub)) ?? this.last.get(sub); // the saved seat is the newer one
    if (found && found.searchId === s.searchId) {
      return { status: 'matched', id: found.id };
    }
    // a second tab or a restarted search must not put one player into two games at once
    if (held) {
      if (await this.d.playing?.(held.id)) {
        this.seekers.delete(sub);
        return { status: 'matched', id: held.id, held: true };
      }
      this.last.delete(sub);
      await this.d.drop?.(sub, held.id);
    }
    const prev = this.seekers.get(sub);
    const same = prev && prev.base === s.base && prev.inc === s.inc && prev.rated === s.rated && prev.searchId === s.searchId;
    this.seekers.set(sub, { sub, base: s.base, inc: s.inc, rated: s.rated, rating: s.rating, since: same ? prev.since : now, seat: s.seat, last: now, searchId:s.searchId });
    const all = [...this.seekers.values()];
    if (all.length < 2) return { status: 'waiting' };
    const blocks = await this.d.blockedAmong(all.map((x) => x.sub));
    const pair = findPair(all, now, (a, b) => blocks.has(`${a}|${b}`));
    if (!pair) return { status: 'waiting' };
    const [a, b] = pair as [Entry, Entry];
    const id = this.d.newId();
    if (!(await this.d.create(id, a.seat, b.seat, this.d.coin() ? 'w' : 'b', a.base, a.inc, a.rated))) return { status: 'waiting' };
    for (const x of [a, b]) {
      this.seekers.delete(x.sub);
      const match = { id, at: now, searchId: x.searchId };
      this.matches.set(x.sub, match);
      this.last.set(x.sub, match);
      await this.d.save?.(x.sub, match);
    }
    // the player who triggered the match hears at once; the other one on their next poll
    return pair.some((x) => x.sub === sub) ? { status: 'matched', id } : { status: 'waiting' };
  }
}
