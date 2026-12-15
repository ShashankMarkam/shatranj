import { useSyncExternalStore } from 'react';

/** Colours that stay apart for most colour-blind players: red, blue, orange, purple, teal, pink. */
export const SQUARE_PALETTE = ['#D64545', '#2F6FD0', '#E08A00', '#8E44AD', '#0F9D9A', '#C2185B'] as const;

/** One square name written in lower case, like e4. */
export const SQUARE_RE = /\b([a-h][1-8])\b/g;

/** Squares named in a text, each given the next colour in the palette in order of first mention. */
export function colourSquares(text: string): Record<string, string> {
  const out: Record<string, string> = {};
  let i = 0;
  for (const m of text.matchAll(SQUARE_RE)) {
    if (!(m[1] in out)) out[m[1]] = SQUARE_PALETTE[i++ % SQUARE_PALETTE.length];
  }
  return out;
}

// Every piece of text on screen that names squares reports them here; the board paints the same squares.
const sources = new Map<string, Record<string, string>>();
let snapshot: Record<string, string> = {};
const subs = new Set<() => void>();

export function setSquareColours(id: string, colours: Record<string, string> | null): void {
  if (colours && Object.keys(colours).length) sources.set(id, colours);
  else if (!sources.delete(id)) return;
  snapshot = Object.assign({}, ...sources.values());
  subs.forEach((f) => f());
}

const NONE: Record<string, string> = {};
export function useSquareColours(): Record<string, string> {
  return useSyncExternalStore((cb) => { subs.add(cb); return () => { subs.delete(cb); }; }, () => snapshot, () => NONE);
}
