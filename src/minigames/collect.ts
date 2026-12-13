/** Mini-games on an empty board: one piece, five stars, collect them all in as few moves as you can. Squares are 0 to 63, a1 = 0. */
export const KINDS = ['rook', 'bishop', 'knight', 'queen', 'king'] as const;
export type Kind = (typeof KINDS)[number];

const ORTHO: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const DIAG: [number, number][] = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const JUMPS: Record<'knight' | 'king', [number, number][]> = {
  knight: [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]],
  king: [...ORTHO, ...DIAG],
};
const RAYS: Record<'rook' | 'bishop' | 'queen', [number, number][]> = { rook: ORTHO, bishop: DIAG, queen: [...ORTHO, ...DIAG] };
const inside = (f: number, r: number) => f >= 0 && f < 8 && r >= 0 && r < 8;

/** Squares the piece can reach in one move on an empty board. */
export function reach(kind: Kind, sq: number): number[] {
  const f = sq % 8;
  const r = Math.floor(sq / 8);
  const out: number[] = [];
  if (kind === 'knight' || kind === 'king') {
    for (const [df, dr] of JUMPS[kind]) if (inside(f + df, r + dr)) out.push((r + dr) * 8 + f + df);
  } else {
    for (const [df, dr] of RAYS[kind]) for (let a = f + df, b = r + dr; inside(a, b); a += df, b += dr) out.push(b * 8 + a);
  }
  return out;
}

/** Fewest moves from one square to every other, by breadth-first search. */
export function distances(kind: Kind, from: number): number[] {
  const d = Array<number>(64).fill(Infinity);
  d[from] = 0;
  const queue = [from];
  for (let i = 0; i < queue.length; i++) for (const n of reach(kind, queue[i])) if (d[n] === Infinity) { d[n] = d[queue[i]] + 1; queue.push(n); }
  return d;
}

function rng(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const hashOf = (s: string): number => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7);
export const nameOf = (sq: number): string => 'abcdefgh'[sq % 8] + (Math.floor(sq / 8) + 1);
export const indexOf = (name: string): number => 'abcdefgh'.indexOf(name[0]) + (Number(name[1]) - 1) * 8;

export interface Level { start: number; stars: number[]; par: number }

/** The same seed always gives the same level. `par` is the fewest moves that collect every star. */
export function makeLevel(kind: Kind, seed: number): Level {
  const next = rng(seed);
  const start = Math.floor(next() * 64);
  const colour = (sq: number) => ((sq % 8) + Math.floor(sq / 8)) % 2;
  // A bishop never changes colour, so its stars must all sit on its own colour.
  const pool = Array.from({ length: 64 }, (_, i) => i).filter((i) => i !== start && (kind !== 'bishop' || colour(i) === colour(start)));
  const stars: number[] = [];
  while (stars.length < 5) stars.push(pool.splice(Math.floor(next() * pool.length), 1)[0]);
  const dist = new Map([start, ...stars].map((s) => [s, distances(kind, s)]));
  let par = Infinity;
  const walk = (at: number, left: number[], total: number) => {
    if (!left.length) { par = Math.min(par, total); return; }
    left.forEach((s, i) => walk(s, [...left.slice(0, i), ...left.slice(i + 1)], total + dist.get(at)![s]));
  };
  walk(start, stars, 0);
  return { start, stars, par };
}

const LETTER: Record<Kind, string> = { rook: 'R', bishop: 'B', knight: 'N', queen: 'Q', king: 'K' };
/** A board showing only the piece. Meant for a board in free mode, where no kings are needed. */
export function fenOf(kind: Kind, sq: number): string {
  const rows: string[] = [];
  for (let r = 7; r >= 0; r--) {
    let row = '';
    let gap = 0;
    for (let f = 0; f < 8; f++) {
      if (r * 8 + f === sq) { row += (gap || '') + LETTER[kind]; gap = 0; } else gap++;
    }
    rows.push(row + (gap || ''));
  }
  return `${rows.join('/')} w - - 0 1`;
}
