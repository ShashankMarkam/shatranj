import { Chess, SQUARES, type Color, type Move, type PieceSymbol, type Square } from 'chess.js';
import { readImbalances, type Finding } from './imbalances';
import { playUci } from './moves';
import { VALUE } from './nudge';
import { storyOf, type Beat } from './story';

/** What a move is for: `think.<key>` words it. `extra` is a reading of the position, for the key that needs one. */
export interface Purpose extends Beat { extra?: Finding }

const other = (c: Color): Color => (c === 'w' ? 'b' : 'w');
const CENTRE: Square[] = ['d4', 'e4', 'd5', 'e5'];
const all = (c: Chess) => c.board().flat().flatMap((p) => (p ? [p] : []));
const hits = (c: Chess, from: Square, to: Square) => c.attackers(to, c.get(from)!.color).includes(from);

/** The same board with the other side to move; king safety is not checked, so only squares and captures may be read from it. */
function turned(c: Chess): Chess {
  const f = c.fen().split(' ');
  f[1] = f[1] === 'w' ? 'b' : 'w';
  f[3] = '-';
  return new Chess(f.join(' '), { skipValidation: true });
}

/** The squares a piece attacks that its own side does not stand on. */
const reach = (c: Chess, from: Square) => SQUARES.filter((q) => c.get(q)?.color !== c.get(from)!.color && hits(c, from, q)).length;

/** Pieces of `side` that stand to be won: attacked by something smaller, or with nothing guarding them. */
const inDanger = (c: Chess, side: Color): Set<string> => new Set(all(c).filter((p) => p.color === side && p.type !== 'k'
  && c.attackers(p.square, other(side)).some((a) => !c.isAttacked(p.square, side) || VALUE[p.type] > (VALUE[c.get(a)!.type] || 99))).map((p) => p.square));

/**
 * What a move is for, read from the board: the strongest reason first, then one more if there is one.
 * `took` is the square the move just before it captured on, `next` the answer it got and `later` the same side's following move, all as played.
 * With `slip` the move lost something, so nothing given up is called a plan.
 * Only what the position (or the game itself) shows is said. It is the move's purpose, not a claim about a player's mind.
 */
export function purposeOf(fen: string, uci: string, { took, next, later, slip }: { took?: string; next?: string; later?: string; slip?: boolean } = {}): Purpose[] {
  const before = new Chess(fen);
  const c = new Chess(fen);
  const m: Move | null = playUci(c, uci);
  if (!m) return [];
  const me = m.color;
  const foe = other(me);
  const out: Purpose[] = [];
  const say = (key: string, params: Record<string, string> = {}, extra?: Finding) => { if (!out.some((o) => o.key === key)) out.push({ key, params: { piece: m.piece, square: m.to, ...params }, ...(extra && { extra }) }); };
  const theirKing = c.findPiece({ type: 'k', color: foe })[0];
  const few = all(before).filter((p) => p.type !== 'p' && p.type !== 'k').length <= 4;

  const [beat] = storyOf(fen, next ? [uci, next] : [uci]);
  if (beat?.key === 'mateNow') return [{ key: 'mate', params: { piece: m.piece, square: beat.params.square } }];
  const castles = /[kq]/.test(m.flags);
  const recapture = !!m.captured && took === m.to;
  if (castles) say('castle', { square: m.flags.includes('k') ? `f${m.to[1]}` : `d${m.to[1]}`, piece: 'r' });
  const checker = before.inCheck() && !!m.captured && before.attackers(before.findPiece({ type: 'k', color: me })[0], foe).includes(m.to);
  if (before.inCheck()) say(checker ? 'takeChecker' : m.piece === 'k' ? 'stepOut' : 'block', checker ? { taken: m.captured! } : {});
  else if (recapture) say('takeBack', { taken: m.captured! });
  // a plain trade or capture is named first; then the ideas a puzzle would be about
  const back = c.isAttacked(m.to, foe) && c.moves({ verbose: true }).some((r) => r.to === m.to);
  if (m.captured && !recapture && back && VALUE[m.captured] === VALUE[m.piece]) say(m.captured === m.piece ? 'swap' : 'trade', { taken: m.captured });
  const gift = beat?.key === 'offer' && (slip || m.piece === 'p' || recapture);
  const big = beat && !gift && ['double', 'discovered', 'fork', 'offer', 'free'].includes(beat.key) && !((recapture || checker) && beat.key === 'free');
  if (big) say(beat.key, beat.params);
  if (m.captured && !out.some((o) => ['takeBack', 'takeChecker', 'trade', 'swap', 'free', 'offer'].includes(o.key))) say('take', { taken: m.captured });
  if (beat && ['pin', 'skewer', 'promote', 'threat', 'attack', 'runner'].includes(beat.key) && !(m.captured && beat.key === 'attack')) say(beat.key, beat.params);
  const held = 'brq'.includes(m.piece) && !out.some((o) => o.key === 'pin') ? inFrontOfQueen(c, m.to) : null;
  if (held && !back) say('pin', { front: held, back: 'q' });
  const chased = m.piece === 'p' ? all(c).find((p) => p.color === foe && p.type !== 'p' && p.type !== 'k' && hits(c, m.to, p.square)) : undefined;
  if (chased) say('attack', { a: chased.type, as: chased.square });
  if (c.inCheck() && !out.some((o) => o.key === 'double' || o.key === 'discovered')) say('check');

  // something of ours was about to be lost
  const danger = inDanger(before, me);
  if (danger.has(m.from) && m.piece !== 'p' && !m.captured && !before.inCheck()) say('save');
  else if (!before.inCheck()) {
    const still = inDanger(c, me);
    const kept = [...danger].find((q) => q !== m.from && c.get(q as Square)?.color === me && !still.has(q) && hits(c, m.to, q as Square));
    if (kept) say('guard', { target: c.get(kept as Square)!.type, at: kept });
  }

  const home = me === 'w' ? '1' : '8';
  const middle = CENTRE.filter((q) => q !== m.to && hits(c, m.to, q));
  const weak = `f${foe === 'b' ? 7 : 2}` as Square;
  const nearKing = (q: Square) => Math.abs(q.charCodeAt(0) - theirKing.charCodeAt(0)) <= 1 && Math.abs(Number(q[1]) - Number(theirKing[1])) <= 1;
  const aims = (n: Chess, from: Square) => all(n).filter((p) => p.color === foe && p.type !== 'k' && nearKing(p.square) && hits(n, from, p.square)).map((p) => p.square);
  if ((m.piece === 'n' ? 'bg' : m.piece === 'b' ? 'cf' : '').includes(m.from[0]) && 'nb'.includes(m.piece) && m.from[1] === home && !m.captured) {
    if (hits(c, m.to, weak) && c.get(weak)?.color === foe) say('developAt', { at: weak });
    else if (middle.length) say('developCentre', { at: middle.slice(0, 2).join(', ') });
    else say('develop');
  }
  if (m.piece === 'p' && !m.captured && !m.promotion) {
    const ahead = all(c).filter((p) => p.color === foe && p.type === 'p' && hits(c, m.to, p.square)).map((p) => p.square);
    if (ahead.length && !few) say('breakPawn', { at: ahead[0] });
    if (CENTRE.includes(m.to)) say('centre');
    const freed = all(before).filter((p) => p.color === me && (p.type === 'b' || p.type === 'q') && reach(before, p.square) === 0 && reach(c, p.square) > 0).sort((a) => (a.type === 'b' ? -1 : 1))[0];
    if (freed) say('opens', { piece: freed.type, at: freed.square });
    // a square one of their pieces could have used, now covered by the pawn
    const kept = SQUARES.filter((q) => !before.get(q) && 'bcdefg'.includes(q[0]) && (me === 'w' ? q[1] <= '5' : q[1] >= '4') && hits(c, m.to, q) && !before.isAttacked(q, me))
      .flatMap((q) => before.attackers(q, foe).map((a) => ({ at: q, by: before.get(a)!.type }))).find((x) => 'nb'.includes(x.by));
    if (kept) say('keepOut', { target: kept.by, at: kept.at });
  }
  // what the position gained for this side
  if (!m.captured || out.length === 0) {
    const had = readImbalances(fen);
    const gained = readImbalances(c.fen()).find((f) => f.side === me && f.id !== 'material' && f.id !== 'space' && !had.some((h) => h.side === me && h.key === f.key && JSON.stringify(h.params) === JSON.stringify(f.params)));
    if (gained) say('gain', {}, gained);
  }
  const aimed = m.piece !== 'p' && m.piece !== 'k' ? aims(c, m.to).filter((q) => !aims(before, m.from).includes(q)) : [];
  if (aimed.length && !out.some((o) => o.key === 'developAt')) say('aim', { at: aimed[0] });
  const loose = m.piece === 'k' ? [] : all(c).filter((p) => p.color === foe && p.type === 'p' && hits(c, m.to, p.square) && !hits(before, m.from, p.square));
  const prey = loose.find((p) => !c.isAttacked(p.square, foe));
  if (prey && !m.captured) say('prey', { at: prey.square });
  if (joined(c, me) && !joined(before, me) && !castles) say('connect');
  // the way there: where the piece goes next, or what this move makes possible
  if (later && later.slice(0, 2) === m.to && later.slice(2, 4) !== m.from && !castles && !m.captured && !c.get(later.slice(2, 4) as Square)) say('route', { at: later.slice(2, 4) });
  const after = later && later.slice(0, 2) !== m.to && !playable(before, later) ? playable(turnedSafe(c), later) : null;
  if (after) say(/[kq]/.test(after.flags) ? 'mayCastle' : 'clears', { san: after.san.replace(/[+#]/, '') });
  // weaker reasons, said only when there is nothing better to say
  const maybe = (key: string, params: Record<string, string> = {}) => { if (!out.length) say(key, params); };
  if ((m.piece === 'r' || m.piece === 'q') && m.from[0] !== m.to[0]) {
    const pawns = all(c).filter((p) => p.type === 'p' && p.square[0] === m.to[0]);
    if (!pawns.some((p) => p.color === me)) say('file', { file: m.to[0] });
    else if (m.piece === 'r') maybe('behind', { at: pawns.find((p) => p.color === me)!.square });
  }
  if (m.piece === 'k' && !castles && !before.inCheck()) {
    const mid = (q: string) => Math.max(Math.abs(q.charCodeAt(0) - 100.5), Math.abs(Number(q[1]) - 4.5));
    say(few ? (mid(m.to) < mid(m.from) ? 'kingIn' : 'kingWalk') : 'kingSafe');
  }
  if (few && m.piece === 'p') maybe('push', { count: String(me === 'w' ? 8 - Number(m.to[1]) : Number(m.to[1]) - 1) });
  const backed = all(c).find((p) => p.color === me && p.square !== m.to && p.type !== 'k' && hits(c, m.to, p.square) && !hits(before, m.from, p.square) && c.isAttacked(p.square, foe));
  if (backed) maybe('support', { target: backed.type, at: backed.square });
  if (loose[0]) maybe('press', { at: loose[0].square });
  if (middle.length && m.piece !== 'p' && m.piece !== 'k') maybe('eyes', { at: middle.slice(0, 2).join(', ') });
  if ('nbrq'.includes(m.piece) && !out.length) {
    const [from, to] = [reach(before, m.from), reach(c, m.to)];
    if (to > from + 1) maybe('room', { a: String(from), b: String(to) });
  }
  if (m.piece === 'p') maybe('space');
  maybe('wait');
  return out.slice(0, 2);
}

/** A piece on a line between `from` and the queen behind it: it can move, but the queen would be lost. */
function inFrontOfQueen(c: Chess, from: Square): PieceSymbol | null {
  const me = c.get(from)!.color;
  const queen = c.findPiece({ type: 'q', color: other(me) })[0];
  if (!queen || hits(c, from, queen)) return null;
  for (const p of all(c)) {
    if (p.color === me || p.type === 'p' || p.type === 'k' || p.type === 'q' || !hits(c, from, p.square)) continue;
    const without = new Chess(c.fen(), { skipValidation: true });
    without.remove(p.square);
    if (without.attackers(queen, me).includes(from)) return p.type;
  }
  return null;
}
/** Both rooks on the back rank with nothing between them. */
function joined(c: Chess, side: Color): boolean {
  const [a, b] = c.findPiece({ type: 'r', color: side });
  const home = side === 'w' ? '1' : '8';
  return !!a && !!b && a[1] === home && b[1] === home && hits(c, a, b);
}

/** The position with the same side to move again, or null when that is not a legal position (it just gave check). */
function turnedSafe(c: Chess): Chess | null {
  if (c.inCheck()) return null;
  try { return new Chess(turned(c).fen()); } catch { return null; }
}
/** The move, when it is legal here. */
function playable(c: Chess | null, uci: string): Move | null {
  return c ? playUci(new Chess(c.fen()), uci) : null;
}
