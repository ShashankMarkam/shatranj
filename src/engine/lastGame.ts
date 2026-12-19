/** The most recent finished bot game, kept in memory only (rule 7: no game history is stored).
 *  It lives until the tab closes, so "Review your last game" works right after playing. */
export interface FinishedGame {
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
}

let last: FinishedGame | null = null;
export const setLastGame = (g: FinishedGame) => { last = g; };
export const getLastGame = () => last;

/** A short built-in game so the review can be tried before you have played one (Black's last move is a blunder). */
export const SAMPLE_GAME: FinishedGame = {
  moves: 'e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 f3g5 d7d5 e4d5 c6a5 c4b5 c7c6 d5c6 b7c6 b5e2 h7h6 g5f3 e5e4 f3e5 f8d6 d2d4 e4d3 e5d3 e8g8 e1g1 c8g4'.split(' '),
  you: 'w',
  botId: 'sample',
  botRating: 1100,
  result: '*',
};
