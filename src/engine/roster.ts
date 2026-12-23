import { MOCK } from '../preview/mock';

export const BOT_GROUPS = ['new', 'club', 'sharp', 'master'] as const;
export type BotGroup = (typeof BOT_GROUPS)[number];
export interface RosterBot { id: string; rating: number; group: BotGroup; piece: string }

const extra: RosterBot[] = [
  { id: 'tara', rating: 350, group: 'new', piece: 'wP' },
  { id: 'kabir', rating: 550, group: 'new', piece: 'bP' },
  { id: 'noor', rating: 1250, group: 'club', piece: 'bN' },
  { id: 'leo', rating: 1550, group: 'sharp', piece: 'bB' },
  { id: 'omar', rating: 1950, group: 'sharp', piece: 'bR' },
  { id: 'ines', rating: 2200, group: 'master', piece: 'wQ' },
  { id: 'viktor', rating: 2500, group: 'master', piece: 'bQ' },
  { id: 'zoya', rating: 2900, group: 'master', piece: 'wK' },
];
// The four the lessons and stage exams send you to keep their ratings.
const known: Record<string, [BotGroup, string]> = { meera: ['new', 'wN'], rohan: ['club', 'wB'], dev: ['club', 'wR'], anaya: ['sharp', 'wN'] };

export const ROSTER: RosterBot[] = [...MOCK.bots.map((b) => ({ ...b, group: known[b.id][0], piece: known[b.id][1] })), ...extra].sort((a, b) => a.rating - b.rating);

/** "Mirror" moves with you: a step up when you beat it, a step down when it beats you. */
const KEY = 'shatranj-mirror';
const STEP = 75;
const clamp = (n: number) => Math.max(350, Math.min(2900, Math.round(n)));
export function mirrorRating(fallback: number): number {
  const n = Number(localStorage.getItem(KEY));
  return clamp(n || fallback);
}
export function mirrorResult(played: number, outcome: 'won' | 'lost' | 'drew'): void {
  localStorage.setItem(KEY, String(clamp(played + (outcome === 'won' ? STEP : outcome === 'lost' ? -STEP : 0))));
}
