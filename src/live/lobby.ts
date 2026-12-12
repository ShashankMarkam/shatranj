// The quick-pairing waiting room. Players poll every few seconds; a player who stops polling drops out after STALE_MS.
// shortcut: state lives in memory, so if the server restarts the waiting players are forgotten and simply re-register on their next poll.
import { findPair, type Seeker } from './pairing';
import type { Seat } from './game';

export interface Seek {
  seat: Seat;
  base: number;
  inc: number;
  rated: boolean;
  rating: number;
}
export type SeekReply = { status: 'waiting' } | { status: 'matched'; id: string };
interface Entry extends Seeker {
  seat: Seat;
  last: number;
}
export interface LobbyDeps {
  /** "a|b" for every pair among these players where either has blocked the other */
  blockedAmong(subs: string[]): Promise<Set<string>>;
  create(id: string, a: Seat, b: Seat, side: 'w' | 'b', base: number, inc: number, rated: boolean): Promise<boolean>;
  newId(): string;
  coin(): boolean;
}
export const STALE_MS = 8_000;
const MATCH_KEEP_MS = 60_000;

export class LobbyCore {
  private seekers = new Map<string, Entry>();
  private matches = new Map<string, { id: string; at: number }>();
  constructor(private d: LobbyDeps) {}

  cancel(sub: string): void {
    this.seekers.delete(sub);
    this.matches.delete(sub);
  }

  async seek(s: Seek, now: number): Promise<SeekReply> {
    for (const [k, v] of this.seekers) if (now - v.last > STALE_MS) this.seekers.delete(k);
    for (const [k, m] of this.matches) if (now - m.at > MATCH_KEEP_MS) this.matches.delete(k);
    const sub = s.seat.sub;
    const found = this.matches.get(sub);
    if (found) {
      this.matches.delete(sub);
      return { status: 'matched', id: found.id };
    }
    const prev = this.seekers.get(sub);
    const same = prev && prev.base === s.base && prev.inc === s.inc && prev.rated === s.rated;
    this.seekers.set(sub, { sub, base: s.base, inc: s.inc, rated: s.rated, rating: s.rating, since: same ? prev.since : now, seat: s.seat, last: now });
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
      this.matches.set(x.sub, { id, at: now });
    }
    // the player who triggered the match hears at once; the other one on their next poll
    this.matches.delete(sub);
    return pair.some((x) => x.sub === sub) ? { status: 'matched', id } : { status: 'waiting' };
  }
}
