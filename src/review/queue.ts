import { checkStamps } from '../stamps/award';
import { db } from '../progress/db';
import { today } from '../progress/clock';
import { INTERVALS, MAX_BOX, addDays } from '../openings/srs';
import type { Exercise } from '../chess/exercise/types';

/** One thing you got wrong, waiting to come back (Leitner boxes, like the opening trainer). */
export interface ReviewCard {
  /** The exercise's id, so a repeat miss updates the same card. */
  id: string;
  fen: string;
  /** The answer: your move, then the reply, and so on. Always starts with your move. */
  line: string[];
  /** The unit it came from, so the screen can say why you are seeing it. */
  unitId: string;
  /** 0 = just missed, then 1 to 7. */
  box: number;
  due: string;
  reps: number;
  lapses: number;
  added: string;
}

export const REVIEW_BATCH = 8;
/** Cards reviewed in a day that make the day count for the streak. */
export const REVIEWS_FOR_STREAK = 3;

/** The answer line for an exercise, or null when it has no single move to replay (tap-the-squares). */
export function lineOf(ex: Exercise): string[] | null {
  if (ex.type === 'makeMove') return ex.correct.length ? [ex.correct[0]] : null;
  if (ex.type === 'puzzle') return ex.line.length ? ex.line : null;
  if (ex.type === 'whichIsBetter') return [ex.options[ex.correctIndex].move];
  return null;
}

export const unitOfLesson = (lessonId: string): string => lessonId.split('-').slice(0, 2).join('-');

/** A clean run moves the card up a box; one or two slips keep it and bring it back tomorrow; more send it back to today. */
export function gradeCard(card: ReviewCard, mistakes: number, day: string): ReviewCard {
  const base = { ...card, reps: card.reps + 1 };
  if (mistakes === 0) {
    const box = Math.min(card.box + 1, MAX_BOX);
    return { ...base, box, due: addDays(day, INTERVALS[box]) };
  }
  if (mistakes <= 2) return { ...base, box: Math.max(card.box, 1), due: addDays(day, 1), lapses: card.lapses + 1 };
  return { ...base, box: 0, due: day, lapses: card.lapses + 1 };
}

/** A missed exercise goes into the queue, due today. Missing it again restarts its box. Never throws. */
export async function addMissed(ex: Exercise, unitId: string): Promise<void> {
  try {
    const line = lineOf(ex);
    if (!line) return;
    const day = today();
    const old = await db.reviewCards.get(ex.id);
    await db.reviewCards.put(old
      ? { ...old, fen: ex.fen, line, box: 0, due: day, lapses: old.lapses + 1 }
      : { id: ex.id, fen: ex.fen, line, unitId, box: 0, due: day, reps: 0, lapses: 0, added: day });
  } catch { /* review is a nicety; never block a lesson */ }
}

export async function dueCards(limit = REVIEW_BATCH): Promise<ReviewCard[]> {
  const rows = await db.reviewCards.where('due').belowOrEqual(today()).toArray();
  return rows.sort((a, b) => a.due.localeCompare(b.due) || a.box - b.box).slice(0, limit);
}

export const dueCount = (): Promise<number> => db.reviewCards.where('due').belowOrEqual(today()).count();

export async function saveGrade(card: ReviewCard, mistakes: number): Promise<void> {
  try {
    // graded on the card as it is now: another tab may have missed it since this one was shown
    await db.transaction('rw', db.reviewCards, async () => {
      await db.reviewCards.put(gradeCard((await db.reviewCards.get(card.id)) ?? card, mistakes, today()));
    });
  } catch { /* ignore */ }
}

/** A puzzle solved on your own in review is no longer one you missed. */
export async function clearMissed(card: ReviewCard): Promise<void> {
  try {
    const key = `${card.fen.split(' ').slice(0, 4).join(' ')}|${card.line.join(' ')}`;
    const last = (await db.puzzleLog.filter((r) => r.positionKey === key).toArray()).pop();
    if (last && !last.correct) await db.puzzleLog.add({ puzzleId: last.puzzleId, positionKey: key, at: new Date().toISOString(), correct: true, outcome: 'clean', review: true, ...(last.themes && { themes: last.themes }) });
  } catch { /* ignore */ }
}

/** A missed puzzle replayed cleanly: its review card moves up too. */
export async function gradePuzzleCard(fen: string): Promise<void> {
  try {
    const card = await db.reviewCards.get(`p:${fen}`);
    if (card) await saveGrade(card, 0);
  } catch { /* ignore */ }
}

/** One card reviewed: counts toward today, and the third one of the day keeps the streak. Never throws. */
export async function recordReview(): Promise<void> {
  try {
    const { addDailyActivity } = await import('../progress/recordLesson');
    await addDailyActivity({ reviews: 1 }, (day) => (day.reviews ?? 0) >= REVIEWS_FOR_STREAK);
    void checkStamps();
  } catch { /* ignore */ }
}

/** Where a card came from besides a lesson unit; the screen words it as "From your game" and so on. */
export const SOURCES = ['game', 'opening', 'puzzle'] as const;
export type Source = (typeof SOURCES)[number];
export const isSource = (u: string): u is Source => (SOURCES as readonly string[]).includes(u);

/** A position you got wrong in a game, an opening line or a puzzle, with the answer line. Never throws. */
export async function addPositionCard(fen: string, line: string[], source: Source): Promise<void> {
  try {
    if (!line.length) return;
    const id = `${source[0]}:${fen}`;
    const day = today();
    const old = await db.reviewCards.get(id);
    await db.reviewCards.put(old
      ? { ...old, line, box: 0, due: day, lapses: old.lapses + 1 }
      : { id, fen, line, unitId: source, box: 0, due: day, reps: 0, lapses: 0, added: day });
  } catch { /* ignore */ }
}
