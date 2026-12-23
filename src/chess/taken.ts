const START = { p: 8, n: 2, b: 2, r: 2, q: 1 } as const;
const POINTS = { p: 1, n: 3, b: 3, r: 5, q: 9 } as const;
type Kind = keyof typeof START;
const KINDS = Object.keys(START) as Kind[];

/** What one side has captured (cheapest first) and how many points ahead it is, read from the position alone. */
export function taken(fen: string, by: 'w' | 'b'): { pieces: Kind[]; lead: number } {
  const board = fen.split(' ')[0];
  const count = (k: Kind, white: boolean) => board.split(white ? k.toUpperCase() : k).length - 1;
  const theirsWhite = by === 'b';
  const gone = { p: 0, n: 0, b: 0, r: 0, q: 0 };
  let promoted = 0;
  for (const k of KINDS) {
    const missing = START[k] - count(k, theirsWhite);
    if (missing < 0) promoted -= missing;
    else gone[k] = missing;
  }
  gone.p = Math.max(0, gone.p - promoted); // a pawn that became a queen was not captured
  const points = (white: boolean) => KINDS.reduce((n, k) => n + count(k, white) * POINTS[k], 0);
  return { pieces: KINDS.flatMap((k) => Array<Kind>(gone[k]).fill(k)), lead: points(!theirsWhite) - points(theirsWhite) };
}
