import type { Grade } from '../engine/grade';
import games from './greats/games.json';
import notes from './greats/notes.json';

/** The famous games told move by move. Moves and scores come from scripts/build-greats.mjs; `tests/unit/greats.test.ts` checks every claim that can be checked. */
export interface Great {
  id: string; white: string; black: string; year: number; place: string; result: 'w' | 'b' | 'd';
  /** The last position: where every piece stands. */
  end: string;
  /** SAN, one space apart. */
  moves: string;
  /** White's score at every position, in centipawns; a mate in n is 10000 - n. */
  cp: number[];
  /** Stockfish's move at every position, one space apart. */
  best: string;
}
export const IDEAS = ['open', 'last', 'shield', 'outpost', 'stop', 'simplify', 'centre', 'passed', 'king', 'zug', 'decoy', 'trap', 'tempo', 'switch', 'file', 'counter'] as const;
export type Idea = (typeof IDEAS)[number];
export interface GreatNotes {
  /** The side whose thinking the story follows. */
  hero: 'w' | 'b';
  /** Move number and side ("17b") of each key moment, its label, and the idea behind it when it is one to guess. */
  moments: { at: string; grade: Grade; idea?: Idea }[];
  /** Where a player's own account can be read. The story says what they wrote in our words. */
  words?: { at: string; by: string; from: string; url: string }[];
}
export interface GreatText { title: string; why: string; white: string; black: string; m: Record<string, string>; words?: Record<string, string> }

export const GREATS: Great[] = Object.entries(games as Record<string, Omit<Great, 'id'>>).map(([id, g]) => ({ id, ...g }));
export const greatById = (id: string): Great | undefined => GREATS.find((g) => g.id === id);
export const notesOf = (id: string): GreatNotes => (notes as unknown as Record<string, GreatNotes>)[id];
/** "17b" -> 34: how many moves have been played once it is on the board. */
export const plyOf = (at: string): number => (parseInt(at, 10) - 1) * 2 + (at.endsWith('b') ? 2 : 1);

/** The stories are long, so each language is its own file, fetched when a famous game is opened. */
export const loadGreatText = (lang: string): Promise<Record<string, GreatText>> =>
  (lang.startsWith('hi') ? import('./greats/hi.json') : import('./greats/en.json')).then((m) => m.default as Record<string, GreatText>);
