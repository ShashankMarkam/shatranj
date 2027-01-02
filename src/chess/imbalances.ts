import { Chess, type Color, type PieceSymbol } from 'chess.js';
import type { IMBALANCES } from '../content/guides';

export type ImbalanceId = (typeof IMBALANCES)[number];

/** One thing a side has going for it. `key` is an i18n key, `params` its values. */
export interface Finding { id: ImbalanceId; side: Color; key: string; params?: Record<string, string | number>; /** The squares the reading is about, so the board can mark them. */ squares?: string[] }

const VALUE: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const FILES = 'abcdefgh';
const HOME: Record<Color, string[]> = { w: ['b1', 'c1', 'f1', 'g1'], b: ['b8', 'c8', 'f8', 'g8'] };
const SIDES: Color[] = ['w', 'b'];
const other = (c: Color): Color => (c === 'w' ? 'b' : 'w');
/** How far a row is from the side's own back rank: 0 at home, 7 on the far side. */
const prog = (c: Color, row: number) => (c === 'w' ? 7 - row : row);

/**
 * Silman's imbalances that rules can read from a position: material, the bishop pair, weak and passed pawns,
 * open files, knight outposts, lead in development, space and king cover. Initiative and the plan need
 * judgement (Stockfish's line), so they are left out on purpose.
 * shortcut: each rule is a simple reading, so Sheru words it as "looks like"; refine a rule when it misfires.
 */
export function readImbalances(fen: string): Finding[] {
  const out: Finding[] = [];
  const add = (id: ImbalanceId, side: Color, key: string, params?: Finding['params'], squares?: string[]) => out.push(squares ? { id, side, key, params, squares } : { id, side, key, params });
  const pieces = new Chess(fen).board().flatMap((rank, row) => rank.flatMap((p, file) => (p ? [{ ...p, row, file }] : [])));
  const of = (c: Color, t?: PieceSymbol) => pieces.filter((p) => p.color === c && (!t || p.type === t));
  const sq = (p: { row: number; file: number }) => FILES[p.file] + (8 - p.row);
  const fullmove = Number(fen.split(' ')[5]) || 1;

  const mat = (c: Color) => of(c).reduce((n, p) => n + VALUE[p.type], 0);
  const lead = mat('w') - mat('b');
  if (lead) add('material', lead > 0 ? 'w' : 'b', 'imb.say.material', { count: Math.abs(lead) });

  for (const c of SIDES) {
    const o = other(c);
    if (of(c, 'b').length >= 2 && of(o, 'b').length < 2) add('pieces', c, 'imb.say.bishopPair', undefined, of(c, 'b').map(sq));

    const pawns = of(c, 'p');
    const theirs = of(o, 'p');
    const isolated = pawns.filter((p) => !pawns.some((q) => Math.abs(q.file - p.file) === 1));
    if (isolated[0]) add('pawns', o, 'imb.say.isolated', { sq: sq(isolated[0]) }, [sq(isolated[0])]);
    const doubled = FILES.split('').filter((_, f) => pawns.filter((p) => p.file === f).length > 1);
    if (doubled[0]) add('pawns', o, 'imb.say.doubled', { file: doubled[0] }, pawns.filter((p) => FILES[p.file] === doubled[0]).map(sq));
    const passed = pawns.filter((p) => !theirs.some((e) => Math.abs(e.file - p.file) <= 1 && prog(c, e.row) > prog(c, p.row)));
    if (passed[0]) add('pawns', c, 'imb.say.passed', { sq: sq(passed[0]) }, [sq(passed[0])]);

    const openFile = (f: number) => !pieces.some((p) => p.type === 'p' && p.file === f);
    const rook = of(c, 'r').find((r) => openFile(r.file) && !of(o, 'r').some((x) => x.file === r.file));
    if (rook) add('files', c, 'imb.say.file', { file: FILES[rook.file] }, [1, 2, 3, 4, 5, 6, 7, 8].map((r) => FILES[rook.file] + r));

    // A square no enemy pawn can ever attack is a good home for a knight (a "hole" in their camp).
    const outpost = of(c, 'n').find((n) => prog(c, n.row) >= 4 && prog(c, n.row) <= 5
      && !theirs.some((e) => Math.abs(e.file - n.file) === 1 && prog(o, n.row) > prog(o, e.row)));
    if (outpost) add('squares', c, 'imb.say.outpost', { sq: sq(outpost) }, [sq(outpost)]);

    // a passed runner holds no ground: it is reported as a passed pawn, not as room for the pieces
    if (pawns.filter((p) => prog(c, p.row) >= 4 && !passed.includes(p)).length > theirs.filter((p) => prog(o, p.row) >= 4).length) add('space', c, 'imb.say.space');

    // King cover is only a target while the other side still has a queen.
    const king = of(c, 'k')[0];
    if (king && of(o, 'q').length) {
      const shield = pawns.filter((p) => Math.abs(p.file - king.file) <= 1 && prog(c, p.row) > prog(c, king.row) && prog(c, p.row) <= prog(c, king.row) + 2).length;
      if (prog(c, king.row) === 0 && (king.file === 3 || king.file === 4) && fullmove >= 6 && !pawns.some((p) => p.file === king.file)) add('king', o, 'imb.say.kingCentre', undefined, [sq(king)]);
      else if (prog(c, king.row) <= 1 && (king.file <= 2 || king.file >= 5) && shield <= 1) add('king', o, 'imb.say.kingCover', undefined, [sq(king)]);
    }
  }

  const undeveloped = (c: Color) => of(c).filter((p) => (p.type === 'n' || p.type === 'b') && HOME[c].includes(sq(p))).length;
  const gap = undeveloped('b') - undeveloped('w');
  if (fullmove <= 15 && Math.abs(gap) >= 2) {
    const lag: Color = gap > 0 ? 'b' : 'w';
    add('development', gap > 0 ? 'w' : 'b', 'imb.say.development', undefined, of(lag).filter((p) => (p.type === 'n' || p.type === 'b') && HOME[lag].includes(sq(p))).map(sq));
  }

  return out;
}
