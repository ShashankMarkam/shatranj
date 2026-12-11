import Dexie, { type EntityTable } from 'dexie';
import type { Card as OpeningCard } from '../openings/srs';

export interface SettingsRow {
  key: 'main';
  language: 'en' | 'hi';
  dailyGoal: 1 | 3 | 5;
  onboarded: boolean;
  startLevel: number | null;
  installTipShown: boolean;
  analyticsOptIn: boolean;
  soundOn?: boolean;
  /** Profile the player edits; `avatar` is an icon name or a small data: image. */
  displayName?: string;
  username?: string;
  avatar?: string;
  profileAt?: string;
  persisted?: boolean;
}

export interface RatingRow {
  key: 'main';
  site: 'chesscom' | 'lichess';
  username: string;
  rapid?: { rating: number; games: number; provisional: boolean };
  blitz?: { rating: number; games: number; provisional: boolean };
  used: 'rapid' | 'blitz' | null;
  mappedLevel: number;
  readAt: string;
}

export interface ProgressRow {
  lessonId: string;
  unitId: string;
  level: number;
  completedAt: string;
  perfect: boolean;
  mistakes: number;
  xp: number;
}

export interface UnitRow {
  unitId: string;
  level: number;
  status: 'locked' | 'open' | 'done' | 'testedOut';
  testBest?: number;
}

export interface DailyRow {
  date: string; // YYYY-MM-DD, local
  xp: number;
  lessons: number;
  puzzles: number;
  goalMet: boolean;
}

export interface StreakRow {
  key: 'main';
  current: number;
  best: number;
  lastActiveDate: string | null;
  freezes: number;
  freezeUsedDates: string[];
}

export interface BadgeRow {
  id: string;
  earnedAt: string;
}

export interface PuzzleRow {
  id: string;
  fen: string;
  solution: string[];
  rating: number;
  themes: string[];
  popularity: number;
  nbPlays: number;
  gameUrl: string;
  bucket: 'placement' | 'practice-1' | 'practice-2' | 'practice-3';
}

export interface PuzzleLogRow {
  seq?: number;
  puzzleId: string;
  at: string;
  correct: boolean;
}

export interface OpeningRepRow {
  famId: string;
  side: 'w' | 'b';
  addedAt: string;
}

export interface MetaRow {
  key: string;
  value: string;
}

export class ShalaDB extends Dexie {
  settings!: EntityTable<SettingsRow, 'key'>;
  rating!: EntityTable<RatingRow, 'key'>;
  progress!: EntityTable<ProgressRow, 'lessonId'>;
  units!: EntityTable<UnitRow, 'unitId'>;
  daily!: EntityTable<DailyRow, 'date'>;
  streak!: EntityTable<StreakRow, 'key'>;
  badges!: EntityTable<BadgeRow, 'id'>;
  puzzles!: EntityTable<PuzzleRow, 'id'>;
  puzzleLog!: EntityTable<PuzzleLogRow, 'seq'>;
  meta!: EntityTable<MetaRow, 'key'>;
  openingRep!: EntityTable<OpeningRepRow, 'famId'>;
  openingCards!: EntityTable<OpeningCard, 'id'>;

  constructor(name = 'shatranj-shala') {
    super(name);
    // Schema from brief section 7.3.
    this.version(1).stores({
      settings: 'key',
      rating: 'key',
      progress: 'lessonId, unitId, level',
      units: 'unitId, level',
      daily: 'date',
      streak: 'key',
      badges: 'id',
      puzzles: 'id, rating, *themes, bucket',
      puzzleLog: '++seq, puzzleId, at, correct',
      meta: 'key',
    });
    // Opening trainer: the openings you chose and how well you know each line.
    this.version(2).stores({
      openingRep: 'famId',
      openingCards: 'id, famId, due',
    });
  }
}

export const db = new ShalaDB();
