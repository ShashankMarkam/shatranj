/** The most recent finished game, kept for this tab only, so a review survives a reload. */
export interface FinishedGame {
  historyId?: string | number;
  /** UCI moves from the starting position. */
  moves: string[];
  /** The side the human played. */
  you: 'w' | 'b';
  botId: string;
  botRating: number;
  /** Result from White's view: '1-0', '0-1' or '1/2-1/2'. */
  result: string;
  /** Seconds each ply took, White's first. */
  times?: number[];
  /** Where the game began, when it was not the normal start. */
  start?: string;
  /** The other player's name, when it is not a bot of ours. */
  opponent?: string;
  /** Your side's name in an imported game, which need not be the person signed in. */
  player?: string;
}

const KEY = 'shatranj-last-game';
let last: FinishedGame | null = null;
export const setLastGame = (g: FinishedGame) => {
  last = g;
  try { sessionStorage.setItem(KEY, JSON.stringify(g)); } catch { /* private mode: memory still works */ }
};
export const getLastGame = (): FinishedGame | null => {
  if (last) return last;
  try { last = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as FinishedGame | null; } catch { last = null; }
  return last;
};

/** A short built-in game so the review can be tried before you have played one (Black's last move is a blunder). */
export const SAMPLE_GAME: FinishedGame = {
  moves: 'e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 f3g5 d7d5 e4d5 c6a5 c4b5 c7c6 d5c6 b7c6 b5e2 h7h6 g5f3 e5e4 f3e5 f8d6 d2d4 e4d3 e5d3 e8g8 e1g1 c8g4'.split(' '),
  you: 'w',
  botId: 'sample',
  botRating: 1100,
  result: '*',
};
