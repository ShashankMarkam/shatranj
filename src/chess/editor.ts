import { Chess } from 'chess.js';

export const EMPTY_KINGS = '4k3/8/8/8/8/8/8/4K3 w - - 0 1';
export interface Rights { K: boolean; Q: boolean; k: boolean; q: boolean }

/** 64 cells, a8 first; each is a FEN piece letter or ''. */
export function cellsOf(fen: string): string[] {
  const out: string[] = [];
  for (const ch of fen.split(' ')[0]) {
    if (ch === '/') continue;
    if (/[1-8]/.test(ch)) for (let i = 0; i < Number(ch); i++) out.push('');
    else out.push(ch);
  }
  return out.length === 64 ? out : Array<string>(64).fill('');
}

/** A FEN from cells, side to move and the castling wishes. A right is kept only if its king and rook stand on their home squares. */
export function fenOf(cells: string[], turn: 'w' | 'b', want: Rights): string {
  const rows: string[] = [];
  for (let r = 0; r < 8; r++) {
    let row = '';
    let gap = 0;
    for (let f = 0; f < 8; f++) {
      const c = cells[r * 8 + f];
      if (!c) gap++;
      else { row += (gap ? gap : '') + c; gap = 0; }
    }
    rows.push(row + (gap ? gap : ''));
  }
  const at = (sq: number) => cells[sq];
  const castle =
    (want.K && at(60) === 'K' && at(63) === 'R' ? 'K' : '') + (want.Q && at(60) === 'K' && at(56) === 'R' ? 'Q' : '') +
    (want.k && at(4) === 'k' && at(7) === 'r' ? 'k' : '') + (want.q && at(4) === 'k' && at(0) === 'r' ? 'q' : '');
  return `${rows.join('/')} ${turn} ${castle || '-'} - 0 1`;
}

/** Null when chess.js accepts the position (one king each, no pawns on the back rank, the side not to move not in check), else a reason key. */
export function problemWith(fen: string): 'kings' | 'pawns' | 'check' | null {
  const cells = cellsOf(fen);
  if (cells.filter((c) => c === 'K').length !== 1 || cells.filter((c) => c === 'k').length !== 1) return 'kings';
  if (cells.some((c, i) => (c === 'P' || c === 'p') && (i < 8 || i > 55))) return 'pawns';
  try {
    new Chess(fen);
    // the side NOT to move must not be in check, or the position could never have arisen
    const parts = fen.split(' ');
    parts[1] = parts[1] === 'w' ? 'b' : 'w';
    return new Chess(parts.join(' '), { skipValidation: true }).isCheck() ? 'check' : null;
  } catch {
    return 'kings';
  }
}
