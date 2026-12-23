/** What is told about a famous game: `m` by move ("17b"), `words` for a player's own account. */
export interface GreatText { title: string; why: string; white: string; black: string; m: Record<string, string>; words?: Record<string, string> }

/** The stories are long, so each language is its own file, fetched when a famous game is opened. */
export const loadGreatText = (lang: string): Promise<Record<string, GreatText>> =>
  (lang.startsWith('hi') ? import('./greats/hi.json') : import('./greats/en.json')).then((m) => m.default as Record<string, GreatText>);
