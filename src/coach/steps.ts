import { db } from '../progress/db';
import { today } from '../progress/clock';
import { loadPath } from '../progress/facts';
import { currentUnitId } from '../progress/unlocks';
import { loadSkills } from '../progress/skills';
import { ALL_UNITS } from '../content/levels';
import { dueCount } from '../review/queue';
import { DRILLS } from '../endgames/drills';
import { loadOpenings } from '../openings/data';
import tactics from '../openings/tactics.json';
import { areaOfSkills, diagnose, type Area } from './diagnose';
import { loadScans } from './scan';
import { letGo, loadMistakes, toFix } from './mistakes';

export type StepKind = 'review' | 'fix' | 'lesson' | 'solve' | 'master' | 'play' | 'drill';
export interface Step { kind: StepKind; to: string; /** How many it takes (cards or puzzles). */ need?: number; /** The theme, lesson, game or weak area it opens. */ what?: string; /** An opening's name, which is not one of our texts. */ name?: string }
/** Today's session: made once a day and then kept, so it does not change under you while you train. */
export interface Plan {
  date: string;
  budgetMinutes?: number;
  level: number;
  focus: Area | null;
  steps: Step[];
  /** Whether there were reviews due and mistakes to fix when it was made. */
  saw?: { due: boolean; fix: boolean };
  /** What was already done when the plan was made. */
  base: Counts;
  /** Steps finished that leave no count behind. */
  ticked: StepKind[];
}
export interface Counts { lessons: number; puzzles: number; reviews: number; games: number; lessonIds?: string[]; /** Puzzles solved on your own today, by theme. */ themes?: Record<string, number> }

const MINUTES: Record<StepKind, number> = { review: 4, fix: 5, lesson: 5, solve: 6, master: 8, drill: 6, play: 12 };
/** Your own mistakes in one session. */
export const FIX_A_DAY = 3;
export const minutesOf = (steps: Step[]): number => steps.reduce((n, s) => n + MINUTES[s.kind], 0);

/** What trains each weak area: puzzle themes from easier to harder. */
const THEMES: Record<Area, string[]> = {
  loose: ['hangingPiece', 'trappedPiece', 'defensiveMove'],
  missed: ['fork', 'pin', 'discoveredAttack', 'skewer', 'deflection'],
  opening: ['opening', 'attackingF2F7'],
  middlegame: ['middlegame', 'kingsideAttack', 'quietMove'],
  endgame: ['pawnEndgame', 'rookEndgame', 'endgame'],
  convert: ['advantage', 'endgame', 'crushing'],
  rush: ['defensiveMove', 'long'],
};
/** Master games that show each area played well. */
export const MASTERS: Record<Area, string[]> = {
  loose: ['petrosian-spassky', 'kasparov-anand', 'short-timman', 'polgar-kasparov', 'marshall-capablanca'],
  missed: ['century', 'levitsky-marshall', 'opera', 'aronian-anand', 'byrne-fischer', 'wei-bruzon', 'rotlewi-rubinstein'],
  opening: ['opera', 'evergreen', 'steinitz-bardeleben', 'deepblue-kasparov', 'polgar-anand'],
  middlegame: ['botvinnik-capablanca', 'fischer-spassky', 'karpov-unzicker', 'karpov-kasparov', 'samisch-nimzowitsch', 'rubinstein-capablanca'],
  endgame: ['capablanca-tartakower', 'lasker-capablanca', 'topalov-shirov', 'carlsen-anand', 'carlsen-nepomniachtchi'],
  convert: ['capablanca-janowski', 'capablanca-tartakower', 'fischer-spassky', 'carlsen-nepomniachtchi', 'karpov-topalov'],
  rush: ['short-timman', 'karpov-unzicker', 'capablanca-marshall', 'petrosian-spassky'],
};
const ANY: Area[] = ['missed', 'middlegame', 'endgame', 'opening'];
/** Where a unit's idea was played in a famous game (the game and the move, as in its story), or the ending to play out.
 *  Only where the story really shows the idea; the other units have none. */
export const USE: Record<string, [great: string, at: string] | [drill: string]> = {
  'L3-U01': ['lasker-bauer', '22w'], 'L3-U02': ['opera', '13w'], 'L3-U04': ['polugaevsky-nezhmetdinov', '33b'], 'L3-U05': ['evergreen', '22w'], 'L3-U06': ['opera', '16w'],
  'L4-U02': ['rotlewi-rubinstein', '22b'], 'L4-U03': ['immortal', '22w'], 'L4-U04': ['botvinnik-capablanca', '30w'], 'L4-U05': ['samisch-nimzowitsch', '24b'], 'L4-U06': ['opposition'],
  'L5-U03': ['kasparov-topalov', '25w'], 'L5-U04': ['rubinstein-capablanca', '16w'], 'L5-U05': ['lucena'], 'L5-U06': ['topalov-shirov', '47b'],
  'L6-U01': ['levitsky-marshall', '23b'], 'L6-U02': ['lasker-bauer', '15w'], 'L6-U05': ['bogoljubow-alekhine', '30b'],
  'L7-U01': ['kasparov-topalov', '36w'], 'L7-U02': ['polugaevsky-nezhmetdinov', '24b'], 'L7-U03': ['samisch-nimzowitsch', '25b'], 'L7-U04': ['kasparov-topalov', '24w'], 'L7-U06': ['petrosian-spassky', '30w'],
};
/** The page for a unit's `USE`, and the text of its button. */
export function putToUse(unitId: string): { to: string; label: string } | null {
  const u = USE[unitId];
  if (!u) return null;
  const [id, at] = u;
  return at ? { to: `/analyze/classics?g=${id}&at=${parseInt(at) * 2 - (at.endsWith('w') ? 1 : 0)}`, label: 'use.master' } : { to: `/train/endgames/${id}`, label: 'use.drill' };
}

/** Units that teach one piece also have a mini-game with that piece. */
export const MINI: Record<string, string> = { 'L1-U02': 'rook', 'L1-U03': 'bishop', 'L1-U04': 'queen', 'L1-U05': 'knight', 'L1-U06': 'king' };
/** Endings to play out against the engine, from easier to harder. */
const ENDINGS = [...DRILLS].sort((a, b) => a.level - b.level);

export interface Facts {
  date: string; level: number; lesson: string | null; due: number; /** Mistakes from your games not fixed yet. */ fix: number; /** Wins you let go and have not won back. */ wins: number; focus: Area | null; minutes: number;
  /** The openings you train that have puzzles of their own. */ openings: { id: string; name: string }[];
  /** Games already guessed, and drills already done. */ guessed: Set<string>; drills: Set<string>; base: Counts;
}

/** One coaching session: warm up on what you missed, learn one thing, solve for your weak spot, study a master, then play. Pure. */
export function makePlan(f: Facts): Plan {
  const n = Number(f.date.replace(/-/g, '')); // turns the choices over from day to day
  const area = f.focus ?? ANY[n % ANY.length];
  const steps: Step[] = [];
  if (f.due > 0) steps.push({ kind: 'review', to: '/train/review', need: Math.min(f.due, 8) });
  if (f.fix > 0) steps.push({ kind: 'fix', to: `/analyze/mistakes/drill${f.focus ? `?area=${f.focus}` : ''}`, need: Math.min(f.fix, FIX_A_DAY), ...(f.focus && { what: f.focus }) });
  if (f.lesson) steps.push({ kind: 'lesson', to: `/lesson/${f.lesson}`, what: f.lesson, need: 1 });
  if (f.level > 1) {
    const theme = THEMES[area][n % THEMES[area].length];
    const mine = area === 'opening' && f.openings[n % f.openings.length]; // better: shots from the openings you play
    steps.push(mine ? { kind: 'solve', to: `/train/openings/${mine.id}/tactics`, need: 5, what: mine.id, name: mine.name } : { kind: 'solve', to: `/train/${theme}/${f.level}`, need: 5, what: theme });
  }
  const pool = MASTERS[area];
  const game = pool.find((g) => !f.guessed.has(g)) ?? pool[n % pool.length];
  const master: Step = { kind: 'master', to: `/analyze/classics?g=${game}&mode=guess`, what: game };
  const drill = ENDINGS.find((d) => d.level <= f.level && !f.drills.has(d.id))?.id;
  if (f.level >= 3) steps.push(master);
  const mini = f.level === 1 && f.lesson && MINI[f.lesson.slice(0, 6)];
  if (mini) steps.push({ kind: 'drill', to: `/play/mini/${mini}`, what: mini });
  else if (f.wins > 0 && area === 'convert') steps.push({ kind: 'drill', to: '/analyze/win', what: 'win' });
  else if (drill && f.level > 1 && (area === 'endgame' || area === 'convert')) steps.push({ kind: 'drill', to: `/train/endgames/${drill}`, what: drill });
  else if (f.level > 1 || !f.lesson || f.lesson >= 'L1-U07') steps.push({ kind: 'play', to: '/play/game' });
  // short on time: the longer parts take turns, day by day; a session is never less than two things
  // Prioritize fixing and understanding mistakes, then fit the remaining work into the budget.
  const kept: Step[] = [];
  for (const s of steps) {
    if (minutesOf(kept) + MINUTES[s.kind] <= f.minutes) kept.push(s);
  }
  // An indivisible activity can be slightly longer than the requested budget.
  if (!kept.length && steps.length) kept.push(steps[0]);
  return { date: f.date, budgetMinutes:f.minutes, level: f.level, focus: f.focus, steps: kept, base: f.base, ticked: [], saw: { due: f.due > 0, fix: f.fix > 0 } };
}

/** Which steps are behind you, from what has been done since the plan was made. */
export function doneSteps(p: Plan, now: Counts): boolean[] {
  return p.steps.map((s) => {
    if (s.kind === 'master' || s.kind === 'drill' || s.kind === 'fix') return p.ticked.includes(s.kind);
    if (s.kind === 'lesson') return now.lessonIds && s.what ? now.lessonIds.includes(s.what) && !p.base.lessonIds?.includes(s.what) : now.lessons - p.base.lessons >= (s.need ?? 1);
    if (s.kind === 'play') return now.games > p.base.games;
    // a themed step counts only that theme; an opening's puzzles carry no tag of their own
    if (s.kind === 'solve' && s.what && !s.name && now.themes && p.base.themes) return (now.themes[s.what] ?? 0) - (p.base.themes[s.what] ?? 0) >= (s.need ?? 1);
    return now[s.kind === 'solve' ? 'puzzles' : 'reviews'] - p.base[s.kind === 'solve' ? 'puzzles' : 'reviews'] >= (s.need ?? 1);
  });
}

const KEY = 'coach:plan';
async function countsNow(day: string): Promise<Counts> {
  const since = new Date(`${day}T00:00:00`).toISOString();
  const [d, bots, online, lessons, solved] = await Promise.all([db.daily.get(day), // the plan's "play a game" step needs a real game: at least five moves each, not one abandoned at once
    db.games.where('at').aboveOrEqual(since).filter((g) => g.moves.length >= 10).count(), db.online.where('at').aboveOrEqual(since).filter((g) => g.moves.length >= 10).count(), db.progress.filter(r=>r.completedAt>=since).toArray(), db.puzzleLog.where('at').aboveOrEqual(since).filter(r=>r.correct && !r.review).toArray()]);
  const themes: Record<string, number> = {};
  for (const r of solved) for (const th of r.themes ?? []) themes[th] = (themes[th] ?? 0) + 1;
  return { lessons: d?.lessons ?? 0, puzzles: d?.puzzles ?? 0, reviews: d?.reviews ?? 0, games: bots + online, lessonIds:lessons.map(r=>r.lessonId), themes };
}

export interface Coach { plan: Plan; done: boolean[]; /** The first step still to do. */ next: Step | null; diagnosis: ReturnType<typeof diagnose>; skill: ReturnType<typeof areaOfSkills>; focus: Area | null; lesson: string | null }

/** Everything the coach knows today, read the same way by every page. Makes today's plan the first time it is asked. */
export async function loadCoach(): Promise<Coach> {
  const date = today();
  const [settings, path, skills, scans, due, now, kept, meta, wrong] = await Promise.all([
    db.settings.get('main'), loadPath(), loadSkills(), loadScans(), dueCount(), countsNow(date), db.meta.get(KEY), db.meta.where('key').startsWith('guess:').toArray(), loadMistakes(),
  ]);
  const level = settings?.startLevel ?? 1;
  const diagnosis = diagnose(scans);
  const skill = areaOfSkills(skills);
  const focus = diagnosis.found[0]?.area ?? skill?.area ?? null;
  const unitId = currentUnitId(ALL_UNITS, path.statuses, path.startLevel);
  const lesson = ALL_UNITS.find((u) => u.id === unitId)?.lessonIds.find((id) => !path.completedLessons.has(id)) ?? null;
  const budgetMinutes=settings?.dailyMinutes ?? Math.round(((settings?.weeklyHours ?? 4)*60)/7);
  let plan: Plan | null = null;
  try { const p = JSON.parse(kept?.value ?? 'null') as Plan | null; if (p?.date === date && p.level === level && ((p.focus === focus && p.budgetMinutes===budgetMinutes) || doneSteps(p, now).some(Boolean))) plan = p; // new games can change the focus, until you have started
    } catch { /* made again below */ }
  // not started yet, and something new needs fixing or reviewing since it was made: make it again
  if (plan && !doneSteps(plan, now).some(Boolean) && ((due > 0 && plan.saw?.due === false) || (plan.saw?.fix === false && toFix(wrong).length > 0))) plan = null;
  if (!plan) {
    const { doneDrills } = await import('../endgames/done');
    const mine = focus === 'opening' ? (await db.openingRep.toArray()).filter((r) => r.famId in tactics) : [];
    const names = mine.length ? await loadOpenings().catch(() => null) : null;
    const openings = mine.flatMap((r) => { const name = names?.famById.get(r.famId)?.name; return name ? [{ id: r.famId, name }] : []; });
    plan = makePlan({ date, level, lesson, due, openings, fix: toFix(wrong).length, wins: letGo(wrong).filter((x) => !x.slip.fixed).length, focus, minutes: budgetMinutes, guessed: new Set(meta.map((m) => m.key.slice(6))), drills: doneDrills(), base: now });
  }
  const done = doneSteps(plan, now);
  return { plan, done, next: plan.steps.find((_, i) => !done[i]) ?? null, diagnosis, skill, focus, lesson };
}
/** Keeps the plan `loadCoach` made. Apart from reading, because a live query may not write. */
export async function keepPlan(plan: Plan): Promise<void> {
  await db.transaction("rw",db.meta,async()=>{
    const kept=await db.meta.get(KEY);
    let current:Plan|null=null;
    try{current=JSON.parse(kept?.value??"null") as Plan|null;}catch{/* repair */}
    // what either tab has finished today stays finished
    const ticked=current?.date===plan.date&&current.level===plan.level?[...new Set([...plan.ticked,...current.ticked])]:plan.ticked;
    const next=JSON.stringify({...plan,ticked});
    if(kept?.value!==next)await db.meta.put({key:KEY,value:next});
  });
}

/** A screen says its part is done. Nothing happens when today's plan has no such step. Never throws. */
export async function finishStep(kind: 'master' | 'drill' | 'fix', what?:string): Promise<void> {
  try {
    await db.transaction("rw",db.meta,async()=>{
    const kept = await db.meta.get(KEY);
    const plan = JSON.parse(kept?.value ?? 'null') as Plan | null;
    if (plan?.date === today() && !plan.ticked.includes(kind) && plan.steps.some(s=>s.kind===kind && (kind==='fix' || s.what===what))) await db.meta.put({ key: KEY, value: JSON.stringify({ ...plan, ticked: [...plan.ticked, kind] }) });
    });
  } catch { /* the plan is a guide, never a block */ }
}
