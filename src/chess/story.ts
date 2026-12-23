import { Chess, type Color, type PieceSymbol, type Square } from 'chess.js';
import { VALUE } from './nudge';
import { playUci } from './moves';

/** One thing a line does, in facts: `story.<key>` words it. */
export interface Beat { key: string; params: Record<string, string> }

const other = (c: Color): Color => (c === 'w' ? 'b' : 'w');
const LINES: PieceSymbol[] = ['b', 'r', 'q'];

/** Enemy pieces `square` attacks that are worth attacking: the king, anything bigger, or anything unprotected. */
function targets(c: Chess, square: Square): { type: PieceSymbol; square: Square }[] {
  const me = c.get(square);
  if (!me) return [];
  return c.board().flat().flatMap((p) => (
    p && p.color !== me.color && p.type !== 'p' && c.attackers(p.square, me.color).includes(square)
      && (p.type === 'k' || VALUE[p.type] > VALUE[me.type] || !c.isAttacked(p.square, p.color))
      ? [{ type: p.type, square: p.square }] : []));
}

/** A piece of theirs behind which `square` hits something more: the front piece is worth less (a pin) or more (a skewer). */
function through(c: Chess, square: Square): { key: 'pin' | 'skewer'; front: PieceSymbol; back: PieceSymbol } | null {
  const me = c.get(square);
  if (!me || !LINES.includes(me.type)) return null;
  for (const front of c.board().flat()) {
    if (!front || front.color === me.color || !c.attackers(front.square, me.color).includes(square)) continue;
    const without = new Chess(c.fen(), { skipValidation: true });
    without.remove(front.square);
    for (const back of without.board().flat()) {
      if (!back || back.color === me.color || back.type === 'p' || c.attackers(back.square, me.color).includes(square)) continue;
      if (!without.attackers(back.square, me.color).includes(square)) continue;
      if (front.type === 'k') return { key: 'skewer', front: 'k', back: back.type };
      if (back.type === 'k' && front.type !== 'p') return { key: 'pin', front: front.type, back: 'k' };
      if (VALUE[front.type] > VALUE[back.type] && VALUE[front.type] > VALUE[me.type]) return { key: 'skewer', front: front.type, back: back.type };
    }
  }
  return null;
}

/** Whether the side that just moved would mate at once if it could move again. */
function matesNext(c: Chess): boolean {
  if (c.inCheck()) return false;
  const [board, turn, castle, , half, full] = c.fen().split(' ');
  const again = new Chess(`${board} ${turn === 'w' ? 'b' : 'w'} ${castle} - ${half} ${full}`);
  return again.moves().some((san) => san.endsWith('#'));
}

/** Whether no enemy pawn can ever stop or take the pawn on `square`. */
function isPassed(c: Chess, square: Square): boolean {
  const me = c.get(square)!.color;
  const near = (q: Square) => Math.abs(q.charCodeAt(0) - square.charCodeAt(0)) <= 1 && (me === 'w' ? q[1] > square[1] : q[1] < square[1]);
  return !c.findPiece({ type: 'p', color: other(me) }).some(near);
}

/**
 * What a solution does on this very board, move by move, from the solver's side: the key idea first, then how it ends.
 * Only what the position proves is said; a line it cannot describe gives nothing.
 */
/** The piece worth `worth` that just moved is taken by `reply`, for less than it cost: a gift, not a trade. */
function givenUp(c: Chess, reply: string | undefined, worth: number): boolean {
  const after = new Chess(c.fen());
  const to = c.history({ verbose: true }).at(-1)?.to;
  const r = reply && playUci(after, reply);
  if (!r || r.to !== to) return false;
  return worth - (after.moves({ verbose: true }).some((x) => x.to === to) ? VALUE[r.piece] : 0) >= 1;
}

export function storyOf(fen: string, line: string[]): Beat[] {
  const c = new Chess(fen);
  const me = c.turn();
  const material = (x: Chess) => x.board().flat().reduce((n, p) => n + (p && p.type !== 'k' ? (p.color === me ? VALUE[p.type] : -VALUE[p.type]) : 0), 0);
  const start = material(c);
  const beats: Beat[] = [];
  let taken: { type: PieceSymbol; san: string } | null = null;
  let idea = false;
  for (let i = 0; i < line.length; i++) {
    const before = new Chess(c.fen());
    const m = playUci(c, line[i]);
    if (!m) break;
    if (m.color !== me) continue;
    if (c.isCheckmate()) {
      const king = c.findPiece({ type: 'k', color: other(me) })[0];
      beats.push({ key: i === 0 ? 'mateNow' : 'mate', params: { san: m.san, square: king } });
      return beats.slice(0, 1).concat(beats.length > 1 ? beats.slice(-1) : []);
    }
    if (m.captured && (!taken || VALUE[m.captured] >= VALUE[taken.type])) taken = { type: m.captured, san: m.san };
    if (idea) continue;
    // the first move that shows an idea is the one worth explaining
    const hit = targets(c, m.to);
    const offered = c.isAttacked(m.to, other(me)) && VALUE[m.piece] > (m.captured ? VALUE[m.captured] : 0) && c.moves({ verbose: true }).some((r) => r.to === m.to);
    const beam = through(c, m.to);
    const checkers = c.inCheck() ? c.attackers(c.findPiece({ type: 'k', color: other(me) })[0], me) : [];
    const opened = checkers.find((s) => s !== m.to);
    const p = { san: m.san, piece: m.piece };
    if (checkers.length > 1) beats.push({ key: 'double', params: p });
    else if (opened) beats.push({ key: 'discovered', params: { ...p, by: c.get(opened)!.type } });
    else if (hit.length > 1 && !offered) beats.push({ key: 'fork', params: { ...p, a: hit[0].type, as: hit[0].square, b: hit[1].type, bs: hit[1].square } });
    else if (offered && givenUp(c, line[i + 1], VALUE[m.piece] - (m.captured ? VALUE[m.captured] : 0))) beats.push({ key: 'offer', params: { ...p, square: m.to } });
    else if (beam) beats.push({ key: beam.key, params: { ...p, front: beam.front, back: beam.back } });
    else if (m.captured && !before.isAttacked(m.to, other(me))) beats.push({ key: 'free', params: { ...p, taken: m.captured, square: m.to } });
    else if (m.promotion) beats.push({ key: 'promote', params: { ...p, square: m.to } });
    else if (c.inCheck()) beats.push({ key: 'check', params: p });
    else if (hit.length === 1 && !offered) beats.push({ key: 'attack', params: { ...p, a: hit[0].type, as: hit[0].square } });
    else if (matesNext(c)) beats.push({ key: 'threat', params: p });
    else if (m.piece === 'p' && isPassed(c, m.to)) beats.push({ key: 'runner', params: { ...p, square: `${m.to[0]}${me === 'w' ? 8 : 1}` } });
    else continue;
    idea = true;
  }
  const won = material(c) - start;
  if (taken && beats[0]?.key !== 'free' && won > 0) beats.push({ key: 'wins', params: { san: taken.san, taken: taken.type } });
  return beats;
}
