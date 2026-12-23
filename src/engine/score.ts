/** Pure helpers for reading Stockfish output. Nothing here touches a Worker, so it is all unit-tested. */

export interface Score {
  /** Centipawns from the side to move's point of view (undefined when it is a mate score). */
  cp?: number;
  /** Moves to mate from the side to move's point of view: positive = side to move mates. */
  mate?: number;
}

export interface InfoLine {
  depth: number;
  multipv: number;
  score: Score;
  pv: string[];
}

/** Parse one "info depth ... score ... pv ..." line. Returns null for lines without a score. */
export function parseInfo(line: string): InfoLine | null {
  if (!line.startsWith('info ') || !line.includes(' score ')) return null;
  const depth = /\bdepth (\d+)/.exec(line);
  const multipv = /\bmultipv (\d+)/.exec(line);
  const cp = /\bscore cp (-?\d+)/.exec(line);
  const mate = /\bscore mate (-?\d+)/.exec(line);
  if (!depth || (!cp && !mate)) return null;
  const pvAt = line.indexOf(' pv ');
  return {
    depth: Number(depth[1]),
    multipv: multipv ? Number(multipv[1]) : 1,
    score: cp ? { cp: Number(cp[1]) } : { mate: Number(mate![1]) },
    pv: pvAt >= 0 ? line.slice(pvAt + 4).trim().split(/\s+/) : [],
  };
}

/** Stockfish reports from the side to move; the eval bar always wants White's point of view. */
export function toWhite(score: Score, turn: 'w' | 'b'): Score {
  const sign = turn === 'w' ? 1 : -1;
  return score.mate !== undefined ? { mate: score.mate * sign } : { cp: (score.cp ?? 0) * sign };
}

/** One number for graphs and win chances: mates count as +/-10000 minus a little for distance. */
export function scoreToCp(score: Score): number {
  if (score.mate !== undefined) {
    if (score.mate === 0) return 0;
    return Math.sign(score.mate) * (10000 - Math.min(Math.abs(score.mate), 100) * 10);
  }
  return score.cp ?? 0;
}

/** Win chance for White in percent (0..100). Same logistic curve Lichess publishes. */
export function winPercent(cp: number): number {
  const c = Math.max(-1000, Math.min(1000, cp));
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * c)) - 1);
}

/** Share of the eval bar that is White's, clamped so a lopsided game never makes it vanish. */
export function barShare(score: Score): number {
  return Math.max(4, Math.min(96, winPercent(scoreToCp(score))));
}

/** "+0.3", "-1.2", "M3" / "-M2" (White's point of view). */
export function formatScore(score: Score): string {
  if (score.mate !== undefined) return `${score.mate < 0 ? '-' : ''}M${Math.abs(score.mate)}`;
  const cp = score.cp ?? 0;
  if (cp >= 10000) return '1-0';
  if (cp <= -10000) return '0-1';
  const v = Math.round(cp / 10) / 10 || 0; // `|| 0` turns -0 into 0, so a level game never shows "-0.0"
  return `${v > 0 ? '+' : ''}${v.toFixed(1)}`;
}
