import type { Scan } from '../progress/db';
import type { Skill } from '../progress/skills';

/** What a game can go wrong on, in the order a coach would fix it when two are equally bad. */
export const AREAS = ['loose', 'missed', 'opening', 'convert', 'middlegame', 'endgame', 'rush'] as const;
export type Area = (typeof AREAS)[number];

export interface Finding {
  area: Area;
  /** Games it happened in, out of the games looked at. */
  games: number;
  of: number;
}
export interface Diagnosis {
  /** Games looked at. */
  games: number;
  /** Worst first; only what showed up in at least two games. */
  found: Finding[];
  /** What there is to be proud of: the area with the fewest games, when enough were read. */
  good: Area | null;
}

export const MIN_GAMES = 3;
const LATEST = 30;
/** A piece given away decides more games than a poor plan does. */
const WEIGHT: Record<Area, number> = { loose: 1.3, missed: 1.15, convert: 1.1, opening: 1, endgame: 1, middlegame: 0.9, rush: 0.8 };
const MISSED = new Set(['mate', 'mateLine', 'winPiece', 'fork', 'pin']);

/** Which areas one game shows. */
export function areasOf(s: Pick<Scan, 'slips' | 'lostWin'>): Set<Area> {
  const out = new Set<Area>();
  for (const x of s.slips) {
    if (x.key === 'hang' || x.key === 'allowsFork') out.add('loose');
    else if (MISSED.has(x.key)) out.add('missed');
    else out.add(x.phase);
    if (x.rushed) out.add('rush');
  }
  if (s.lostWin) out.add('convert');
  return out;
}

/** What your latest games have in common. Pure, so the same games always give the same answer. */
export function diagnose(scans: Scan[]): Diagnosis {
  const latest = [...scans].sort((a, b) => b.at.localeCompare(a.at)).slice(0, LATEST);
  const seen = latest.map(areasOf);
  const count = (a: Area) => seen.filter((s) => s.has(a)).length;
  const enough = latest.length >= MIN_GAMES;
  const found = AREAS.map((area) => ({ area, games: count(area), of: latest.length }))
    .filter((f) => enough && f.games >= 2)
    .sort((a, b) => b.games * WEIGHT[b.area] - a.games * WEIGHT[a.area]);
  const best = latest.length >= 5 ? [...AREAS].filter((a) => a !== 'rush' && a !== 'endgame' && a !== 'convert').sort((a, b) => count(a) - count(b))[0] : null;
  return { games: latest.length, found, good: best && count(best) / latest.length <= 0.2 ? best : null };
}

/** The weakest measured puzzle skill, as an area. Used until there are games to read. */
const SKILL_AREA: Partial<Record<Skill['id'], Area>> = { hanging: 'loose', forks: 'missed', mates: 'missed', calculation: 'missed', endgames: 'endgame', openings: 'opening' };
export function areaOfSkills(skills: Skill[]): { area: Area; pct: number } | null {
  const known = skills.filter((s) => s.pct !== null && s.pct < 80).sort((a, b) => a.pct! - b.pct!)[0];
  return known ? { area: SKILL_AREA[known.id]!, pct: known.pct! } : null;
}
