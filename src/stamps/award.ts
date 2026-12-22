import { db, type GameRow, type PuzzleLogRow } from '../progress/db';
import { loadPath } from '../progress/facts';
import { loadBest } from '../puzzles/modes';
import { doneDrills } from '../endgames/done';
import { outcomeOf } from '../games/store';
import { STAMPS, type StampSnapshot } from './catalog';
import { announceStamps } from './events';

/** What the finished bot games add up to. */
export function gameFacts(games: Pick<GameRow, 'moves' | 'you' | 'result' | 'botRating'>[]) {
  const wins = games.filter((g) => outcomeOf(g) === 'won');
  const full = (g: { moves: string[] }) => Math.ceil(g.moves.length / 2);
  return {
    games: games.length,
    wins: wins.length,
    draws: games.filter((g) => outcomeOf(g) === 'drew').length,
    bestBotBeaten: Math.max(0, ...wins.map((g) => g.botRating)),
    fastestWin: wins.length ? Math.min(...wins.map(full)) : 0,
    longestGame: Math.max(0, ...games.map(full)),
    queenWins: wins.filter((g) => g.moves.some((m, i) => m[4] === 'q' && (i % 2 === 0) === (g.you === 'w'))).length,
  };
}

/** The most right answers in a row, and the highest rating reached. */
export function puzzleFacts(log: Pick<PuzzleLogRow, 'correct' | 'ratingAfter'>[]) {
  let run = 0;
  let puzzleRun = 0;
  let puzzleRating = 0;
  for (const r of log) {
    run = r.correct ? run + 1 : 0;
    puzzleRun = Math.max(puzzleRun, run);
    puzzleRating = Math.max(puzzleRating, r.ratingAfter ?? 0);
  }
  return { puzzleRun, puzzleRating };
}

export async function loadSnapshot(): Promise<StampSnapshot> {
  const [progress, streak, daily, rating, log, games, ratedGames, cards, path] = await Promise.all([
    db.progress.toArray(),
    db.streak.get('main'),
    db.daily.toArray(),
    db.rating.get('main'),
    db.puzzleLog.toArray(),
    db.games.toArray(),
    db.ratingLog.count(),
    db.openingCards.toArray(),
    loadPath(),
  ]);
  const sum = (f: (d: (typeof daily)[number]) => number) => daily.reduce((n, d) => n + f(d), 0);
  return {
    lessons: progress.length,
    perfectLessons: progress.filter((p) => p.perfect).length,
    units: [...path.statuses.values()].filter((s) => s === 'done' || s === 'testedOut').length,
    bestStreak: streak?.best ?? 0,
    xp: sum((d) => d.xp),
    ratingImported: !!rating,
    puzzles: sum((d) => d.puzzles),
    ...puzzleFacts(log),
    storm: loadBest().storm,
    ...gameFacts(games),
    ratedGames,
    reviews: sum((d) => d.reviews ?? 0),
    openingLines: cards.filter((c) => c.box >= 3).length,
    endgames: doneDrills().size,
  };
}

/** Give a stamp if the player does not have it yet. Returns true when it is new. */
export async function grantStamp(id: string): Promise<boolean> {
  if (await db.badges.get(id)) return false;
  await db.badges.put({ id, earnedAt: new Date().toISOString() });
  return true;
}

/** Check every automatic stamp against the player's progress; returns the ids earned just now. Never throws. */
export async function awardStamps(): Promise<string[]> {
  try {
    const snap = await loadSnapshot();
    const fresh: string[] = [];
    for (const s of STAMPS) {
      if (s.earned?.(snap) && (await grantStamp(s.id))) fresh.push(s.id);
    }
    return fresh;
  } catch {
    return [];
  }
}

/** Stamp earned by doing something once (switching theme, language). Never throws. */
export async function grantEventStamp(id: string): Promise<string[]> {
  try {
    return (await grantStamp(id)) ? [id] : [];
  } catch {
    return [];
  }
}

/** After a game, a puzzle, a review and so on: give any stamp that is now earned and show it. */
export const checkStamps = (): Promise<void> => awardStamps().then(announceStamps);
