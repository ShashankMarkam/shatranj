import type { Side } from './data';

/** One line in the repertoire and how well it is known (Leitner boxes, brief rule 7: no game history). */
export interface Card {
  /** The opening line's id. */
  id: string;
  famId: string;
  /** The side you play when you train this line. */
  side: Side;
  /** 0 = new or forgotten, then 1 to 7. */
  box: number;
  /** YYYY-MM-DD, local date. */
  due: string;
  /** Times this line has been drilled. */
  reps: number;
  lapses: number;
  /** The day it was first drilled, to cap new lines per day. */
  introduced: string | null;
  added: string;
}

/** Days until the next review after each box. */
export const INTERVALS = [0, 1, 3, 7, 14, 30, 60, 120] as const;
export const MAX_BOX = INTERVALS.length - 1;

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function newCard(id: string, famId: string, side: Side, today: string): Card {
  return { id, famId, side, box: 0, due: today, reps: 0, lapses: 0, introduced: null, added: today };
}

/**
 * A perfect run moves the line up one box. One or two slips keep it where it is and bring it
 * back tomorrow. Three or more slips send it back to the start, due again today.
 */
export function grade(card: Card, mistakes: number, today: string): Card {
  const base = { ...card, reps: card.reps + 1, introduced: card.introduced ?? today };
  if (mistakes === 0) {
    const box = Math.min(card.box + 1, MAX_BOX);
    return { ...base, box, due: addDays(today, INTERVALS[box]) };
  }
  if (mistakes <= 2) {
    const box = Math.max(card.box, 1);
    return { ...base, box, due: addDays(today, 1), lapses: card.lapses + 1 };
  }
  return { ...base, box: 0, due: today, lapses: card.lapses + 1 };
}

export const isNew = (c: Card) => c.reps === 0;
export const isDue = (c: Card, today: string) => c.reps > 0 && c.due <= today;

export interface Counts { due: number; fresh: number; learned: number; total: number }

export function countCards(cards: Card[], today: string): Counts {
  return {
    due: cards.filter((c) => isDue(c, today)).length,
    fresh: cards.filter(isNew).length,
    learned: cards.filter((c) => c.reps > 0).length,
    total: cards.length,
  };
}

/**
 * Today's session: lines that are due (longest overdue first, weakest box first), then new lines
 * in the order they were added, with at most `newPerDay` introduced per day.
 */
export function pickSession(cards: Card[], today: string, opts: { size?: number; newPerDay?: number; famId?: string } = {}): Card[] {
  const size = opts.size ?? 10;
  const newPerDay = opts.newPerDay ?? 5;
  const pool = opts.famId ? cards.filter((c) => c.famId === opts.famId) : cards;
  const due = pool.filter((c) => isDue(c, today)).sort((a, b) => a.due.localeCompare(b.due) || a.box - b.box || a.id.localeCompare(b.id));
  const introducedToday = cards.filter((c) => c.introduced === today && c.reps > 0).length;
  const room = Math.max(0, newPerDay - introducedToday);
  const fresh = pool.filter(isNew).slice(0, room);
  return [...due, ...fresh].slice(0, size);
}
