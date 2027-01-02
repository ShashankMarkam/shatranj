import type { Side } from '../openings/data';
import { db } from '../progress/db';

export const CONTROLS = { '3+2': { base: 3, inc: 2 }, '5+3': { base: 5, inc: 3 }, '10+0': { base: 10, inc: 0 }, '15+10': { base: 15, inc: 10 }, none: { base: 0, inc: 0 } } as const;
export type Control = keyof typeof CONTROLS;
export const isControl = (v: string | null): v is Control => v !== null && Object.hasOwn(CONTROLS, v);

/** How you like to play bots, kept on this device. */
export interface BotOptions { takeback: boolean; hints: boolean; repertoire: boolean }
const KEY = 'shatranj-bot-options';
/** Every helper starts switched off; a player's own choice is kept. */
const OFF: BotOptions = { takeback: false, hints: false, repertoire: false };
export function loadBotOptions(): BotOptions {
  try { return { ...OFF, ...(JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<BotOptions>) }; } catch { return { ...OFF }; }
}
export const saveBotOptions = (o: BotOptions) => localStorage.setItem(KEY, JSON.stringify(o));

/** The lines you are learning with this colour, as UCI moves: the bot can steer the game into them. */
export async function repertoireLines(side: Side): Promise<string[][]> {
  const cards = (await db.openingCards.toArray()).filter((c) => c.side === side);
  if (!cards.length) return [];
  const { loadOpenings } = await import('../openings/data');
  const data = await loadOpenings();
  return cards.map((c) => data.lineById.get(c.id)?.uci).filter((x): x is string[] => !!x);
}

/** The bot's next move from your lines, or null once the game has left them. */
export function repertoireMove(lines: string[][], played: string[], rand: () => number): string | null {
  const next = lines.filter((l) => l.length > played.length && played.every((m, i) => l[i] === m)).map((l) => l[played.length]);
  return next.length ? next[Math.floor(rand() * next.length) % next.length] : null;
}
