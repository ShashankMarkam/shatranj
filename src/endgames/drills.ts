// Endgame drills: a position, which side you play, and what counts as success.
// Kept free of non-erasable TypeScript so scripts/check-endgames.mjs can import it directly.
// Every position is checked against Stockfish by `npm run endgames`: win drills must be winning, draw drills drawn.

export type Goal = 'mate' | 'promote' | 'draw';
export type Group = 'mates' | 'pawns' | 'rooks';
export interface Drill {
  id: string;
  group: Group;
  fen: string;
  /** The side you play. If it is not that side's move in `fen`, the engine plays first. */
  you: 'w' | 'b';
  goal: Goal;
}

export const DRILLS: Drill[] = [
  { id: 'mateQ', group: 'mates', fen: '8/8/8/3k4/8/8/4Q3/4K3 w - - 0 1', you: 'w', goal: 'mate' },
  { id: 'mateR', group: 'mates', fen: '8/8/8/4k3/8/8/8/R3K3 w - - 0 1', you: 'w', goal: 'mate' },
  { id: 'sixth', group: 'pawns', fen: '4k3/8/4K3/4P3/8/8/8/8 w - - 0 1', you: 'w', goal: 'promote' },
  { id: 'opposition', group: 'pawns', fen: '8/8/8/4k3/8/4K3/4P3/8 b - - 0 1', you: 'w', goal: 'promote' },
  { id: 'hold', group: 'pawns', fen: '8/3k4/8/3P4/3K4/8/8/8 b - - 0 1', you: 'b', goal: 'draw' },
  { id: 'corner', group: 'pawns', fen: '7k/8/6K1/7P/8/8/8/8 w - - 0 1', you: 'b', goal: 'draw' },
  { id: 'lucena', group: 'rooks', fen: '1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1', you: 'w', goal: 'promote' },
  { id: 'philidor', group: 'rooks', fen: '4k3/8/r7/3P4/4K3/8/8/7R b - - 0 1', you: 'b', goal: 'draw' },
];

export const GROUPS: Group[] = ['mates', 'pawns', 'rooks'];
