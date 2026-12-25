import { Chess } from 'chess.js';
import { playUci, toUci } from './moves';
import { START } from './parseInput';

/** What was written about a position, and every move played from it: the first is the main line, the others are side lines. */
interface Stem { note?: string; next: Twig[] }
export interface Twig extends Stem { uci: string; san: string; /** "!" to "?!", as printed after the move. */ mark?: string }
export interface Tree extends Stem { start: string; /** Who played, where and when, from a pasted PGN. */ tags?: Record<string, string> }
/** Where you are: which move was taken at each step from the start. */
export type Path = number[];

const MARKS = ['!', '?', '!!', '??', '!?', '?!'];

export const stemAt = (tree: Tree, path: Path): Stem => path.reduce<Stem>((x, i) => x.next[i], tree);
/** The moves up to `path`, then on along the main line to the end; and the path to that end. */
export function lineOf(tree: Tree, path: Path): { twigs: Twig[]; full: Path } {
  const twigs: Twig[] = [], full: Path = [];
  for (let at: Stem = tree; at.next.length;) { const i = path[full.length] ?? 0; at = at.next[i]; twigs.push(at as Twig); full.push(i); }
  return { twigs, full };
}
export const hasBranches = (tree: Tree): boolean => { for (const todo: Stem[] = [tree]; todo.length;) { const x = todo.pop()!; if (x.next.length > 1 || x.note || (x as Twig).mark) return true; todo.push(...x.next); } return false; };

export function fromMoves(start: string, moves: string[]): Tree {
  const tree: Tree = { start, next: [] };
  const c = new Chess(start);
  let at: Stem = tree;
  for (const uci of moves) { const m = playUci(c, uci); if (!m) break; const twig: Twig = { uci, san: m.san, next: [] }; at.next.push(twig); at = twig; }
  return tree;
}

/** The same tree with one position changed. What is not on the way there is shared, not copied. */
function edit<T extends Stem>(at: T, path: Path, change: (x: Stem) => Partial<Stem>): T {
  if (!path.length) return { ...at, ...change(at) };
  const [i, ...rest] = path;
  return { ...at, next: at.next.map((x, k) => (k === i ? edit(x, rest, change) : x)) };
}
/** Play a move: along a line that is already there, or as a new side line. */
export function play(tree: Tree, path: Path, uci: string, san: string): { tree: Tree; path: Path } {
  const { next } = stemAt(tree, path);
  const known = next.findIndex((x) => x.uci === uci);
  if (known >= 0) return { tree, path: [...path, known] };
  return { tree: edit(tree, path, (x) => ({ next: [...x.next, { uci, san, next: [] }] })), path: [...path, next.length] };
}
export const write = (tree: Tree, path: Path, note: string): Tree => edit(tree, path, () => ({ note: note.trim() || undefined }));
/** Take a move out, with everything after it. */
export const cut = (tree: Tree, path: Path): Tree => edit(tree, path.slice(0, -1), (x) => ({ next: x.next.filter((_, k) => k !== path.at(-1)) }));
/** Make the line you are on the main line, all the way. */
export function promote(tree: Tree, path: Path): Tree {
  return path.reduce((t, i, d) => (i ? edit(t, Array<number>(d).fill(0), (x) => ({ next: [x.next[i], ...x.next.filter((_, k) => k !== i)] })) : t), tree);
}

/** The tree as PGN text, side lines in brackets and notes in braces, the way every chess program reads it. */
export function toPgn(tree: Tree): string {
  const [, turn, , , , no] = tree.start.split(' ');
  const first = (Number(no) - 1) * 2 + (turn === 'b' ? 1 : 0);
  const number = (ply: number, always: boolean) => (ply % 2 === 0 ? `${ply / 2 + 1}. ` : always ? `${(ply + 1) / 2}... ` : '');
  const one = (x: Twig, ply: number, always: boolean) => number(ply, always) + x.san + (x.mark ? ` $${MARKS.indexOf(x.mark) + 1}` : '') + note(x);
  const note = (x: Stem) => (x.note ? ` {${x.note.replace(/[{}]/g, '')}}` : '');
  const after = (x: Stem, ply: number, always: boolean): string => {
    const out: string[] = [];
    for (; x.next.length; ply++) {
      const [main, ...side] = x.next;
      out.push(one(main, ply, always), ...side.map((s) => `(${[one(s, ply, true), after(s, ply + 1, !!s.note)].filter(Boolean).join(' ')})`));
      always = !!main.note || side.length > 0;
      x = main;
    }
    return out.join(' ');
  };
  const tags = { Event: 'Shatranj', Result: '*', ...tree.tags, ...(tree.start !== START && { SetUp: '1', FEN: tree.start }) };
  return `${Object.entries(tags).map(([k, v]) => `[${k} "${v.replace(/["\\]/g, '\\$&')}"]`).join('\n')}\n\n${[note(tree).trim(), after(tree, first, true), tags.Result].filter(Boolean).join(' ')}\n`;
}

const TOKEN = /\{([^}]*)\}|;([^\n]*)|\$(\d+)|(\()|(\))|((?:O-O-O|O-O|0-0-0|0-0)[+#]?|[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](?:=?[QRBN])?[+#]?)([!?]{1,2})?|(1-0|0-1|1\/2-1\/2|\*)|\d+\.+|\S/g;
/** Read the first game of a PGN with its side lines, notes and marks. Null when it is not one, or a move in it is impossible. */
export function fromPgn(text: string): Tree | null {
  const tags: Record<string, string> = {};
  const body = text.replace(/^[ \t]*\[(\w+)\s+"((?:[^"\\]|\\.)*)"\][ \t]*$/gm, (_, k: string, v: string) => { tags[k] ??= v.replace(/\\(.)/g, '$1'); return ''; });
  const { FEN, SetUp: _, ...rest } = tags;
  void _;
  try {
    const c = new Chess(FEN ?? START);
    const tree: Tree = { start: FEN ? c.fen() : START, tags: rest, next: [] };
    let at: Stem = tree, fen = c.fen();
    let before: { at: Stem; fen: string } | null = null; // the position the last move was played from: where a bracket starts
    const open: { at: Stem; fen: string; before: { at: Stem; fen: string } | null }[] = [];
    let waiting = ''; // a note in front of the first move of a side line
    for (const [token, brace, semi, nag, left, right, san, mark, result] of body.matchAll(TOKEN)) {
      if (brace !== undefined || semi !== undefined) {
        const note = (brace ?? semi).replace(/\[%[^\]]*\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 2000);
        if (!note) continue;
        if (open.length && !before) waiting = `${waiting} ${note}`.trim();
        else at.note = [at.note, note].filter(Boolean).join(' ');
      } else if (nag) {
        if (before && MARKS[Number(nag) - 1]) (at as Twig).mark = MARKS[Number(nag) - 1];
      } else if (left) {
        if (!before) return null;
        open.push({ at, fen, before });
        ({ at, fen } = before);
        before = null;
      } else if (right) {
        const back = open.pop();
        if (!back) return null;
        ({ at, fen, before } = back);
        waiting = '';
      } else if (san) {
        if (c.fen() !== fen) c.load(fen);
        const m = c.move(san.replaceAll('0', 'O')); // throws when it cannot be played
        const uci = toUci(m);
        let twig = at.next.find((x) => x.uci === uci);
        if (!twig) at.next.push((twig = { uci, san: m.san, ...(mark && { mark }), ...(waiting && { note: waiting }), next: [] }));
        waiting = '';
        before = { at, fen };
        at = twig;
        fen = c.fen();
      } else if (result) {
        if (!open.length) break;
      } else if (!/^[\d.…]/.test(token)) return null;
    }
    return tree.next.length || FEN ? tree : null;
  } catch {
    return null;
  }
}
