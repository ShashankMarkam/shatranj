export type Site = 'chesscom' | 'lichess';

export interface Perf {
  rating: number;
  games: number;
  provisional: boolean;
}

/** Same shape from the browser path and from the proxy (brief section 10.2). */
export interface RatingResult {
  site: Site;
  username: string;
  rapid?: Perf;
  blitz?: Perf;
  fetchedAt: string; // ISO
  via: 'browser' | 'proxy';
}

export type RatingErrorCode = 'invalid' | 'notFound' | 'closed' | 'rateLimited' | 'offline' | 'unknown';

export class RatingError extends Error {
  readonly code: RatingErrorCode;
  /** Seconds to wait, for rateLimited. */
  readonly retryAfter?: number;
  constructor(code: RatingErrorCode, retryAfter?: number) {
    super(code); // never shown to people; the UI maps `code` to a translated message
    this.name = 'RatingError';
    this.code = code;
    this.retryAfter = retryAfter;
  }
}
