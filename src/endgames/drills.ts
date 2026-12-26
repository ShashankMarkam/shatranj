// Endgame drills: a position, which side you play, and what counts as success.
// Kept free of non-erasable TypeScript so scripts/check-endgames.mjs can import it directly.
// `npm run endgames` checks every one: the result against the endgame tablebase (or Stockfish above seven men),
// and that it can be won, held and lost with the rules in judge.ts.

/** `keep` is for your own games: stay winning for a while. */
export type Goal = 'mate' | 'promote' | 'win' | 'draw' | 'keep';
export type Group = 'mates' | 'pawns' | 'rooks' | 'queens' | 'minors';
export interface Drill {
  id: string;
  group: Group;
  /** The course level from which the coach may ask for it. */
  level: number;
  fen: string;
  /** The side you play. If it is not that side's move in `fen`, the engine plays first. */
  you: 'w' | 'b';
  goal: Goal;
}

/** From easier to harder in each group. */
export const DRILLS: Drill[] = [
  { id: 'mateQ', group: 'mates', level: 2, fen: '8/8/8/3k4/8/8/4Q3/4K3 w - - 0 1', you: 'w', goal: 'mate' },
  { id: 'mate2R', group: 'mates', level: 2, fen: '8/8/8/4k3/8/8/8/RR2K3 w - - 0 1', you: 'w', goal: 'mate' },
  { id: 'mateR', group: 'mates', level: 3, fen: '8/8/8/4k3/8/8/8/R3K3 w - - 0 1', you: 'w', goal: 'mate' },
  { id: 'mateBB', group: 'mates', level: 6, fen: '8/8/8/3k4/8/8/8/2B1KB2 w - - 0 1', you: 'w', goal: 'mate' },
  { id: 'mateBN', group: 'mates', level: 8, fen: '4k3/8/4K3/4N3/4B3/8/8/8 w - - 0 1', you: 'w', goal: 'mate' },
  { id: 'mateBNfull', group: 'mates', level: 9, fen: '8/8/8/3k4/8/8/8/2B1K1N1 w - - 0 1', you: 'w', goal: 'mate' },

  { id: 'square', group: 'pawns', level: 2, fen: '8/8/3k4/7P/8/8/8/K7 w - - 0 1', you: 'w', goal: 'promote' },
  { id: 'sixth', group: 'pawns', level: 3, fen: '4k3/8/4K3/4P3/8/8/8/8 w - - 0 1', you: 'w', goal: 'promote' },
  { id: 'keysq', group: 'pawns', level: 3, fen: '4k3/8/8/8/8/8/4P3/4K3 w - - 0 1', you: 'w', goal: 'promote' },
  { id: 'opposition', group: 'pawns', level: 3, fen: '8/8/8/4k3/8/4K3/4P3/8 b - - 0 1', you: 'w', goal: 'promote' },
  { id: 'corner', group: 'pawns', level: 4, fen: '7k/8/6K1/7P/8/8/8/8 w - - 0 1', you: 'b', goal: 'draw' },
  { id: 'hold', group: 'pawns', level: 4, fen: '8/3k4/8/3P4/3K4/8/8/8 b - - 0 1', you: 'b', goal: 'draw' },
  { id: 'outside', group: 'pawns', level: 4, fen: '8/8/4k1p1/7p/P2K3P/6P1/8/8 w - - 0 1', you: 'w', goal: 'promote' },
  { id: 'guarded', group: 'pawns', level: 5, fen: '8/8/3k4/pP5p/P3K2P/8/8/8 w - - 0 1', you: 'w', goal: 'promote' },
  { id: 'breakthrough', group: 'pawns', level: 5, fen: '6k1/ppp5/8/PPP5/8/8/8/6K1 w - - 0 1', you: 'w', goal: 'promote' },
  { id: 'trebuchet', group: 'pawns', level: 5, fen: '8/8/2K5/4p3/4P3/6k1/8/8 w - - 0 1', you: 'w', goal: 'promote' },
  { id: 'reti', group: 'pawns', level: 6, fen: '7K/8/k1P5/7p/8/8/8/8 w - - 0 1', you: 'w', goal: 'draw' },

  { id: 'rookCut', group: 'rooks', level: 4, fen: '8/8/1k6/1p6/8/8/8/6KR w - - 0 1', you: 'w', goal: 'win' },
  { id: 'lucena', group: 'rooks', level: 5, fen: '1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1', you: 'w', goal: 'promote' },
  { id: 'philidor', group: 'rooks', level: 5, fen: '4k3/8/r7/3P4/4K3/8/8/7R b - - 0 1', you: 'b', goal: 'draw' },
  { id: 'behind', group: 'rooks', level: 5, fen: '8/6k1/r7/P7/8/4K3/8/R7 w - - 0 1', you: 'w', goal: 'win' },
  { id: 'trick7', group: 'rooks', level: 5, fen: 'R7/P4k2/8/8/8/8/r7/6K1 w - - 0 1', you: 'w', goal: 'win' },
  { id: 'rookRace', group: 'rooks', level: 5, fen: '8/8/8/R7/2pk4/8/8/6K1 w - - 0 1', you: 'w', goal: 'win' },
  { id: 'twoPawns', group: 'rooks', level: 5, fen: '8/8/1PP5/8/8/4k3/r7/6K1 w - - 0 1', you: 'w', goal: 'promote' },
  { id: 'hold7', group: 'rooks', level: 6, fen: 'R7/P5k1/8/8/8/8/r7/6K1 b - - 0 1', you: 'b', goal: 'draw' },
  { id: 'passive', group: 'rooks', level: 6, fen: '1r4k1/R7/5KP1/8/8/8/8/8 b - - 0 1', you: 'b', goal: 'draw' },
  { id: 'shortSide', group: 'rooks', level: 7, fen: '4k3/R7/4K3/4P3/8/8/8/1r6 b - - 0 1', you: 'b', goal: 'draw' },
  { id: 'vancura', group: 'rooks', level: 7, fen: 'R7/6k1/P4r2/8/8/4K3/8/8 b - - 0 1', you: 'b', goal: 'draw' },
  { id: 'front', group: 'rooks', level: 7, fen: '3r4/8/5k2/8/2KP4/8/8/4R3 b - - 0 1', you: 'b', goal: 'draw' },

  { id: 'queenPawn', group: 'queens', level: 5, fen: 'Q7/8/8/8/8/8/3pk3/7K w - - 0 1', you: 'w', goal: 'win' },
  { id: 'queenRookPawn', group: 'queens', level: 5, fen: '8/8/8/3QK3/8/8/pk6/8 w - - 0 1', you: 'b', goal: 'draw' },
  { id: 'queenBishopPawn', group: 'queens', level: 6, fen: 'Q7/8/8/4K3/8/8/1kp5/8 w - - 0 1', you: 'b', goal: 'draw' },
  { id: 'queenNear', group: 'queens', level: 6, fen: '8/8/8/8/3K4/8/pk6/3Q4 w - - 0 1', you: 'w', goal: 'mate' },
  { id: 'queenRook', group: 'queens', level: 7, fen: '1k6/1r6/2K5/8/8/8/8/4Q3 w - - 0 1', you: 'w', goal: 'win' },
  { id: 'queenRookFull', group: 'queens', level: 9, fen: '8/8/8/3k4/3r4/8/8/KQ6 w - - 0 1', you: 'w', goal: 'win' },

  { id: 'wrongBishop', group: 'minors', level: 4, fen: '8/5k2/8/6KP/4B3/8/8/8 b - - 0 1', you: 'b', goal: 'draw' },
  { id: 'knightFork', group: 'minors', level: 4, fen: '8/8/8/8/3N4/p1k5/8/7K w - - 0 1', you: 'w', goal: 'draw' },
  { id: 'trapKnight', group: 'minors', level: 6, fen: '8/8/8/8/3K4/8/1R6/n1k5 w - - 0 1', you: 'w', goal: 'win' },
  { id: 'rookBishop', group: 'minors', level: 6, fen: '7k/8/5K2/8/8/8/R7/7b b - - 0 1', you: 'b', goal: 'draw' },
  { id: 'rookKnight', group: 'minors', level: 6, fen: '3k4/8/3K4/8/3n4/8/8/7R b - - 0 1', you: 'b', goal: 'draw' },
  { id: 'opposite', group: 'minors', level: 7, fen: '8/2b1k3/8/3PPB2/3K4/8/8/8 b - - 0 1', you: 'b', goal: 'draw' },
  { id: 'diversion', group: 'minors', level: 8, fen: '2K5/1P6/2k5/8/8/4B3/7b/8 w - - 0 1', you: 'w', goal: 'promote' },
];

export const GROUPS: Group[] = ['mates', 'pawns', 'rooks', 'queens', 'minors'];
