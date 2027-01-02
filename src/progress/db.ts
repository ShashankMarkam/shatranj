import type { Reason, Speed } from '../live/game';
import Dexie, { type EntityTable } from 'dexie';
import { deviceDb } from './owner';
import type { Card as OpeningCard } from '../openings/srs';
import type { ReviewCard } from '../review/queue';

export interface SettingsRow {
  key: 'main';
  language: 'en' | 'hi';
  dailyGoal: 1 | 3 | 5;
  onboarded: boolean;
  startLevel: number | null;
  /** The rating the player says they have (Chess.com, Lichess, FIDE or other). Drives where guided learning starts. */
  selfRating?: number;
  selfSite?: 'chesscom' | 'lichess' | 'fide' | 'other';
  installTipShown: boolean;
  analyticsOptIn: boolean;
  soundOn?: boolean;
  /** Board and play preferences. They stay on this device (not part of account sync). */
  soundTheme?: 'soft' | 'wood' | 'chime';
  boardTheme?: string;
  moveMethod?: 'both' | 'click' | 'drag';
  showLegal?: boolean;
  coords?: boolean;
  lastMove?: boolean;
  autoQueen?: boolean;
  pieceStyle?: string;
  anim?: 'off' | 'fast' | 'normal' | 'slow';
  confirmMove?: boolean;
  confirmResign?: boolean;
  premove?: boolean;
  lowTime?: boolean;
  hideRatings?: boolean;
  focus?: boolean;
  botChat?: boolean;
  homePlay?: boolean;
  homeRecent?: boolean;
  notifyFriends?: boolean;
  notifyReviews?: boolean;
  /** Access and data choices (device only). */
  textSize?: 'normal' | 'large' | 'xlarge';
  calm?: boolean;
  contrast?: boolean;
  dataSaver?: boolean;
  showEval?: boolean;
  typeMoves?: boolean;
  nudge?: boolean;
  humanBots?: boolean;
  /** Profile the player edits; `avatar` is an icon name or a small data: image. */
  displayName?: string;
  username?: string;
  avatar?: string;
  /** Small picture worn beside the name (src/profile/flairs.ts); empty for none. */
  flair?: string;
  profileAt?: string;
  /** When the level or daily goal was last chosen, so the newest choice wins across devices. */
  goalAt?: string;
  persisted?: boolean;
  /** Colour each square named in a lesson's text, and the same square on the board. */
  chat?: boolean;
  hideNames?: boolean;
  moveNames?: 'letters' | 'words';
  speakMoves?: boolean;
  safeColours?: boolean;
  readFont?: boolean;
  squareColours?: boolean;
  /** Hours a week the player plans to practise, a rating goal with a date, and the highest stage exam passed. */
  weeklyHours?: number;
  dailyMinutes?: number;
  placementProvisional?: boolean;
  goal?: { target: number; by: string; from: number; setOn?: string };
  stagePassed?: number;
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

export interface ActivityCounts { xp: number; lessons: number; puzzles: number; reviews?: number }
export interface DailyRow {
  date: string; // YYYY-MM-DD, local
  xp: number;
  lessons: number;
  puzzles: number;
  /** Cards from the review queue reviewed today. */
  reviews?: number;
  goalMet: boolean;
  /** Legacy aggregate is retained once; per-device monotone counters dedupe independent work. */
  baseline?: ActivityCounts;
  parts?: Record<string, ActivityCounts>;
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
  positionKey?: string;
  outcome?: 'clean' | 'missed' | 'assisted' | 'revealed';
  review?: boolean;
  at: string;
  correct: boolean;
  /** Your puzzle rating after this attempt, and the change it caused. */
  ratingAfter?: number;
  delta?: number;
  /** The puzzle's themes, for the skill map. Missing on answers logged before it existed. */
  themes?: string[];
}

/** A finished bot game. Saved on this device only: never uploaded, never synced (CLAUDE.md rule 7). */
export interface GameRow {
  id?: number;
  at: string;
  moves: string[];
  you: 'w' | 'b';
  botId: string;
  botRating: number;
  result: '1-0' | '0-1' | '1/2-1/2';
  tc: string;
  /** Seconds each ply took, White's first. Only bot games record it (for the clock trainer). */
  times?: number[];
  /** A hint or a take-back was used: kept in history, but it moves no bot rating. */
  assisted?: boolean;
  /** Starred by the player: kept however old it gets. */
  fav?: boolean;
  /** How it ended; missing on games saved before this was stored. */
  reason?: Reason;
  /** The other player's display name, for online games. */
  name?: string;
}

/** This device's copy of a finished online game. The account keeps the original; `botId` is the opponent's username. */
export interface OnlineRow extends Omit<GameRow, 'id' | 'fav'> {
  id: string;
  speed: Speed;
  rated: boolean;
  /** Your rating before and after a rated game. */
  from?: number;
  to?: number;
}

/** One side's accuracy in a reviewed game, in percent. Null: too few moves to say. */
export interface SideNote { all: number | null; opening: number | null; middlegame: number | null; endgame: number | null }
/** One move of yours that cost a lot: which half-move, how bad, why (`reason.*`), and in which part of the game. */
export interface Slip {
  ply: number;
  key: string;
  phase: 'opening' | 'middlegame' | 'endgame';
  rushed?: boolean;
  /** The position you had to move in, what you played, the engine's line and its score there (White's side). */
  fen?: string;
  played?: string;
  /** Their best answer to it, which is what made it wrong. */
  reply?: string;
  line?: string[];
  score?: { cp?: number; mate?: number };
  /** The piece at stake, when one was left to be taken. */
  piece?: string;
  /** You have since found a good move here yourself. */
  fixed?: boolean;
}
/** What Sheru learnt from a game you played. `v` 2 keeps the position of each mistake; older scans are read again.
 *  An imported game keeps only this, never its moves. */
export interface Scan {
  v?: 2;
  at: string;
  you: 'w' | 'b';
  result: 'won' | 'drew' | 'lost';
  slips: Slip[];
  /** You were winning clearly and did not win. */
  lostWin?: boolean;
  /** Imported games only: where from, against whom, how fast. Your own games are looked up in the history. */
  from?: 'lichess' | 'chesscom' | 'pgn';
  opp?: string;
  speed?: string;
}
/** What is remembered about a game: its review and what the coach found (key: the moves, or "x:" and an id for an imported game), or a star on an online game (key: the game's id). */
export interface NoteRow { key: string; w?: SideNote; b?: SideNote; fav?: boolean; scan?: Scan }

/** One point on a rating graph. Online ratings are logged when a rated game ends; puzzles and bots are derived. */
export interface RatingLogRow {
  key: string; // e.g. live:<gameId>, so a point is never logged twice
  mode: string; // bullet | blitz | rapid | classical
  at: string;
  rating: number;
}

/** A saved analysis: a start position and the moves played from it. Stays on this device. */
export interface StudyRow {
  id?: number;
  at: string;
  title: string;
  /** Optional label the list is grouped by. */
  collection: string;
  start: string;
  /** The main line. */
  moves: string[];
  /** All of it, with side lines and notes. Older ones have only their moves. */
  pgn?: string;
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

/** One month (Chess.com) or one stretch (Lichess) of somebody's games, as they were downloaded. */
export interface ImportRow { key: string; /** "lichess:bob" */ who: string; /** When it was downloaded. */ at: string; pgn: string }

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
  games!: EntityTable<GameRow, 'id'>;
  ratingLog!: EntityTable<RatingLogRow, 'key'>;
  studies!: EntityTable<StudyRow, 'id'>;
  reviewCards!: EntityTable<ReviewCard, 'id'>;
  online!: EntityTable<OnlineRow, 'id'>;
  notes!: EntityTable<NoteRow, 'key'>;
  imports!: EntityTable<ImportRow, 'key'>;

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
    this.version(3).stores({
      games: '++id, at',
    });
    this.version(4).stores({
      ratingLog: 'key, mode, at',
    });
    this.version(5).stores({
      studies: '++id, collection, at',
    });
    // The review queue: exercises you missed, coming back on a schedule.
    this.version(6).stores({
      reviewCards: 'id, due',
    });
    // Online games, copied here so the history and statistics open at once, and what reviews found.
    this.version(7).stores({
      online: 'id, at',
      notes: 'key',
    });
    this.version(8).stores({
      imports: 'key, who',
    });
  }
}

export const db = new ShalaDB(deviceDb());
