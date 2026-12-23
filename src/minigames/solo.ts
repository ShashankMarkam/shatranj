/** Solo chess: only your own pieces, every move captures, no piece captures more than twice, and one piece is left.
 *  A king, if there is one, can never be captured, so it must be that last piece. Squares are 0 to 63, a1 = 0. */
export type SoloKind = 'R' | 'B' | 'N' | 'Q' | 'K';
export interface SoloPiece { sq: number; kind: SoloKind; used: number }
export const SOLO_MAX_USES = 2;

const file = (s: number) => s % 8;
const rank = (s: number) => Math.floor(s / 8);

/** Can this kind move from `a` to `b`, with nothing standing between them? */
export function sees(kind: SoloKind, a: number, b: number, taken: Set<number>): boolean {
  if (a === b) return false;
  const df = file(b) - file(a);
  const dr = rank(b) - rank(a);
  const x = Math.abs(df);
  const y = Math.abs(dr);
  if (kind === 'N') return x * y === 2;
  if (kind === 'K') return x <= 1 && y <= 1;
  const straight = !df || !dr;
  const diagonal = x === y;
  if (kind === 'R' ? !straight : kind === 'B' ? !diagonal : !(straight || diagonal)) return false;
  const step = Math.sign(dr) * 8 + Math.sign(df);
  for (let s = a + step; s !== b; s += step) if (taken.has(s)) return false;
  return true;
}

export function captures(pieces: SoloPiece[], from: number): number[] {
  const me = pieces.find((p) => p.sq === from);
  if (!me || me.used >= SOLO_MAX_USES) return [];
  const taken = new Set(pieces.map((p) => p.sq));
  return pieces.filter((p) => p.kind !== 'K' && sees(me.kind, from, p.sq, taken)).map((p) => p.sq);
}

export function play(pieces: SoloPiece[], from: number, to: number): SoloPiece[] {
  return pieces.filter((p) => p.sq !== to).map((p) => (p.sq === from ? { ...p, sq: to, used: p.used + 1 } : p));
}

export const stuck = (pieces: SoloPiece[]): boolean => pieces.length > 1 && pieces.every((p) => !captures(pieces, p.sq).length);

/** Build a puzzle backwards from the last piece, so it always has a solution: each step moves one piece back and leaves a new
 *  one where it stood. */
export function makeSolo(count: number, seed: number): SoloPiece[] {
  let s = seed | 0;
  const rand = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const pick = <T,>(a: T[]) => a[Math.floor(rand() * a.length)];
  const others: SoloKind[] = ['R', 'B', 'N', 'N', 'B', 'R', 'Q'];
  for (;;) {
    const last: SoloKind = rand() < 0.35 ? 'K' : pick(others);
    let pieces: SoloPiece[] = [{ sq: Math.floor(rand() * 64), kind: last, used: 0 }];
    for (let tries = 0; pieces.length < count && tries < 200; tries++) {
      const mover = pick(pieces);
      if (mover.used >= SOLO_MAX_USES) continue;
      const taken = new Set(pieces.map((p) => p.sq));
      const from = Array.from({ length: 64 }, (_, i) => i).filter((i) => !taken.has(i) && sees(mover.kind, i, mover.sq, taken));
      if (!from.length) continue;
      const back = pick(from);
      pieces = [...pieces.map((p) => (p === mover ? { ...p, sq: back, used: p.used + 1 } : p)), { sq: mover.sq, kind: pick(others), used: 0 }];
    }
    if (pieces.length === count) return pieces.map((p) => ({ ...p, used: 0 }));
  }
}

export function soloFen(pieces: SoloPiece[]): string {
  const rows: string[] = [];
  for (let r = 7; r >= 0; r--) {
    let row = '';
    let gap = 0;
    for (let f = 0; f < 8; f++) {
      const p = pieces.find((x) => x.sq === r * 8 + f);
      if (p) { row += (gap || '') + p.kind; gap = 0; } else gap++;
    }
    rows.push(row + (gap || ''));
  }
  return `${rows.join('/')} w - - 0 1`;
}
