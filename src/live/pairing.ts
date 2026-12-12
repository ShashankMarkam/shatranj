// Quick pairing: who may be matched with whom. Pure, so the lobby only has to call it.
export interface Seeker {
  sub: string;
  base: number;
  inc: number;
  rated: boolean;
  rating: number;
  /** when this player started looking (ms) */
  since: number;
}

/** How far apart in rating a player will accept: 100 to start, 50 more every 5 seconds, never more than 600. */
export const tolerance = (s: Seeker, now: number): number => Math.min(600, 100 + 50 * Math.floor(Math.max(0, now - s.since) / 5000));

/** The best compatible pair (closest ratings), or null. `blocked(a, b)` says whether either has blocked the other. */
export function findPair(seekers: Seeker[], now: number, blocked: (a: string, b: string) => boolean = () => false): [Seeker, Seeker] | null {
  let best: [Seeker, Seeker] | null = null;
  let gap = Infinity;
  for (let i = 0; i < seekers.length; i++) {
    for (let j = i + 1; j < seekers.length; j++) {
      const a = seekers[i];
      const b = seekers[j];
      if (a.sub === b.sub || a.base !== b.base || a.inc !== b.inc || a.rated !== b.rated) continue;
      const d = Math.abs(a.rating - b.rating);
      if (d > Math.max(tolerance(a, now), tolerance(b, now)) || blocked(a.sub, b.sub)) continue;
      if (d < gap) { gap = d; best = [a, b]; }
    }
  }
  return best;
}
