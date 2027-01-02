import { db, type PuzzleLogRow } from './db';

/** The skills on the map: which puzzle themes feed each one, and where to practise it. */
export const SKILLS = [
  { id: 'mates', themes: ['mate'], to: '/train/mateIn1' },
  { id: 'forks', themes: ['fork', 'pin', 'skewer', 'discoveredAttack'], to: '/train/fork' },
  { id: 'hanging', themes: ['hangingPiece', 'trappedPiece'], to: '/train/hangingPiece' },
  { id: 'calculation', themes: ['long', 'veryLong'], to: '/train/calculation' },
  { id: 'endgames', themes: ['endgame'], to: '/train/endgames' },
  { id: 'openings', themes: [], to: '/train/openings' },
] as const;
export type SkillId = (typeof SKILLS)[number]['id'];
/** The only themes worth keeping with an answer: the log is synced, so it stays small. */
export const skillThemes = (themes: readonly string[]): string[] => themes.filter((x) => COACHED.includes(x) || SKILLS.some((s) => (s.themes as readonly string[]).includes(x)));
/** Themes the coach can set as a task, so it can tell that the task itself was done. */
const COACHED = ['defensiveMove', 'deflection', 'opening', 'attackingF2F7', 'middlegame', 'kingsideAttack', 'quietMove', 'pawnEndgame', 'rookEndgame', 'advantage', 'crushing'];
export interface Skill { id: SkillId; to: string; n: number; /** Share right, 0 to 100, or null with too few answers to say. */ pct: number | null }

export const MIN_ANSWERS = 5;
const RECENT = 30;

/** How often you get each skill right, from your last 30 answers in it. Openings use the lines you have learnt. */
export function skillsOf(log: Pick<PuzzleLogRow, 'correct' | 'themes' | 'review' | 'outcome'>[], lines: { box: number }[]): Skill[] {
  return SKILLS.map(({ id, themes, to }) => {
    const hits = id === 'openings'
      ? lines.map((l) => l.box >= 3)
      : log.filter((r) => !r.review && (!r.outcome || r.outcome==='clean' || r.outcome==='missed') && r.themes?.some((x) => (themes as readonly string[]).includes(x))).slice(-RECENT).map((r) => r.correct);
    return { id, to, n: hits.length, pct: hits.length < MIN_ANSWERS ? null : Math.round((hits.filter(Boolean).length / hits.length) * 100) };
  });
}

/** What to work on next: the weakest measured skill, or the first one not measured yet. */
export function nextFocus(skills: Skill[]): Skill {
  const known = skills.filter((s) => s.pct !== null).sort((a, b) => a.pct! - b.pct!);
  return known[0] && known[0].pct! < 80 ? known[0] : skills.find((s) => s.pct === null) ?? known[0];
}

export const loadSkills = async () => skillsOf(await db.puzzleLog.orderBy("at").toArray(), await db.openingCards.toArray());
