import { db } from './db';
import { outcomeOf } from '../games/store';
import { loadBest as loadModeBest } from '../puzzles/modes';
import { loadBest } from '../train/best';
import { MOCK } from '../preview/mock';

export interface Stage { id: 1 | 2 | 3 | 4 | 5 | 6; key: 'knight' | 'bishop' | 'rook' | 'queen' | 'king' | 'master'; lo: number; hi: number }

/** Six stages by rating. The first one also holds everyone starting out below 600. */
export const STAGES: Stage[] = [
  { id: 1, key: 'knight', lo: 0, hi: 1000 },
  { id: 2, key: 'bishop', lo: 1000, hi: 1400 },
  { id: 3, key: 'rook', lo: 1400, hi: 1800 },
  { id: 4, key: 'queen', lo: 1800, hi: 2100 },
  { id: 5, key: 'king', lo: 2100, hi: 2300 },
  { id: 6, key: 'master', lo: 2300, hi: Infinity },
];

export const stageOf = (rating: number): Stage => STAGES.find((s) => rating < s.hi) ?? STAGES[STAGES.length - 1];

/** What the exam asks for at a stage. The last stage has no exam. */
export interface ExamNeeds { storm: number; calc: number; botRating: number }
export function examNeeds(stage: Stage): ExamNeeds {
  const botRating = MOCK.bots.find((b) => b.rating >= stage.hi - 300)?.rating ?? MOCK.bots[MOCK.bots.length - 1].rating;
  return { storm: 6 + 3 * stage.id, calc: 3, botRating };
}

export interface ExamProgress { storm: number; calc: number; botWin: boolean }
export async function readExamProgress(needs: ExamNeeds): Promise<ExamProgress> {
  const games = await db.games.toArray().catch(() => []);
  return {
    storm: loadModeBest().storm,
    calc: loadBest('calc'),
    botWin: games.some((g) => g.botRating >= needs.botRating && outcomeOf(g) === 'won'),
  };
}

export const examPassed = (needs: ExamNeeds, p: ExamProgress): boolean => p.storm >= needs.storm && p.calc >= needs.calc && p.botWin;
