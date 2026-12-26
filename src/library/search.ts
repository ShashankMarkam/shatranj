import type { Side } from '../openings/data';
import type { MasterGame } from './library';
import { greatById } from '../content/greats';
import { nameOf } from './players';

/*
 * Each game is played through on a bare board while two running sums are kept, one of every piece and one of the pawns
 * alone; equal sums mean equal positions. All 8,000 games take a moment, so there is no index to build or keep in step.
 */
const MEN = 'PNBRQKpnbrqk';
const WORTH = [1, 3, 3, 5, 9, 0];
const TURN = 12 * 64 * 2;
const KEY = new Int32Array(TURN + 2); // a random number for each piece on each square, in two halves
for (let i = 0, s = 0x9e3779b9; i < KEY.length; i++) { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; KEY[i] = s; }
const at = (uci: string, i: number) => uci.charCodeAt(i) - 97 + 8 * (uci.charCodeAt(i + 1) - 49);

class Standing {
  board = new Int8Array(64).fill(-1);
  men = new Int8Array(12);
  /** Every piece, in two halves; then the pawns, in two halves. */
  sum = new Int32Array(4);
  constructor(fen: string) {
    const [rows, turn] = fen.split(' ');
    rows.split('/').forEach((row, r) => { let f = 0; for (const c of row) { if (c > '0' && c < '9') f += Number(c); else this.put(MEN.indexOf(c), 8 * (7 - r) + f++, 1); } });
    if (turn === 'b') this.pass();
  }
  /** A number of its own for this position. */
  get key(): number { return (this.sum[0] >>> 0) * 0x200000 + (this.sum[1] >>> 11); }
  /** Points of one side; without the pawns when asked. */
  worth(side: Side, pieces = false): number { let n = 0; for (let i = pieces ? 1 : 0; i < 5; i++) n += WORTH[i] * this.men[i + (side === 'w' ? 0 : 6)]; return n; }
  private put(man: number, sq: number, by: 1 | -1) {
    if (man < 0) return;
    const k = (man * 64 + sq) * 2;
    this.sum[0] ^= KEY[k]; this.sum[1] ^= KEY[k + 1];
    if (man % 6 === 0) { this.sum[2] ^= KEY[k]; this.sum[3] ^= KEY[k + 1]; }
    this.men[man] += by;
    this.board[sq] = by > 0 ? man : -1;
  }
  private pass() { this.sum[0] ^= KEY[TURN]; this.sum[1] ^= KEY[TURN + 1]; }
  /** The moves were checked when the library was built; here they are only carried out. */
  play(uci: string) {
    const from = at(uci, 0), to = at(uci, 2), man = this.board[from];
    this.put(man, from, -1);
    if (this.board[to] >= 0) this.put(this.board[to], to, -1);
    else if (man % 6 === 0 && (from & 7) !== (to & 7)) { const passed = (from & 56) | (to & 7); this.put(this.board[passed], passed, -1); }
    this.put(uci[4] ? (man < 6 ? 0 : 6) + 'pnbrq'.indexOf(uci[4]) : man, to, 1);
    if (man % 6 === 5 && Math.abs(from - to) === 2) { const [a, b] = to > from ? [to + 1, to - 1] : [to - 2, to + 1]; const rook = this.board[a]; this.put(rook, a, -1); this.put(rook, b, 1); }
    this.pass();
  }
}
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w';

export interface Hit { game: MasterGame; /** The half move after which it stood on the board. */ at: number }
/** Every game that had this position; or, for the pawns alone, the games where they stood like this, the longest first. */
export function find(games: MasterGame[], fen: string, pawns = false): Hit[] {
  const want = new Standing(fen).sum, a = pawns ? 2 : 0;
  const out: (Hit & { stood: number })[] = [];
  for (const game of games) {
    const s = new Standing(START);
    let first = -1, stood = 0;
    for (let i = 0; ; i++) {
      if (s.sum[a] === want[a] && s.sum[a + 1] === want[a + 1]) { if (first < 0) first = i; stood++; if (!pawns) break; }
      if (i === game.moves.length) break;
      s.play(game.moves[i]);
    }
    if (first >= 0) out.push({ game, at: first, stood });
  }
  return pawns ? out.sort((x, y) => y.stood - x.stood) : out;
}

/** What each game is an example of. */
export const THEMES = ['short', 'less', 'opposite', 'queens', 'ending'] as const;
export type Theme = (typeof THEMES)[number];
const seen = new WeakMap<MasterGame, Set<Theme>>();
export function themesOf(game: MasterGame): Set<Theme> {
  let out = seen.get(game);
  if (out) return out;
  seen.set(game, (out = new Set()));
  const s = new Standing(START), n = game.moves.length;
  const wing: Partial<Record<Side, boolean>> = {};
  let behind = 0;
  if (game.result !== 'd' && n <= 60) out.add('short');
  game.moves.forEach((m, i) => {
    if (s.board[at(m, 0)] % 6 === 5 && Math.abs(at(m, 0) - at(m, 2)) === 2) wing[i % 2 ? 'b' : 'w'] = at(m, 2) > at(m, 0);
    s.play(m);
    if (game.result !== 'd') {
      const lead = s.worth('w') - s.worth('b');
      behind = (game.result === 'w' ? lead : -lead) <= -2 ? behind + 1 : 0;
      if (behind === 6) out.add('less'); // two points for three moves each: longer than an exchange that is still going on
    }
    if (i < 40 && !s.men[4] && !s.men[10]) out.add('queens');
    if (i < n - 10 && s.worth('w', true) <= 13 && s.worth('b', true) <= 13) out.add('ending');
  });
  if (wing.w !== undefined && wing.b !== undefined && wing.w !== wing.b) out.add('opposite');
  return out;
}
/** Themes about winning: counted out of the wins, and for one player they have to be their own. */
export const ofWins = (theme: Theme): boolean => theme === 'short' || theme === 'less';
export const shows = (game: MasterGame, theme: Theme, me?: Side): boolean => themesOf(game).has(theme) && (!me || !ofWins(theme) || game.result === me);

export const sideOf = (game: MasterGame, name: string): Side => (nameOf(game.white) === name ? 'w' : 'b');
export interface Record3 { n: number; won: number; drawn: number }
const add = (r: Record3, game: MasterGame, me: Side) => { r.n++; if (game.result === me) r.won++; else if (game.result === 'd') r.drawn++; };
/** Points out of a hundred: a win counts one, a draw a half. */
export const score = (r: Record3): number => Math.round(((r.won + r.drawn / 2) / (r.n || 1)) * 100);

export interface Style extends Record3 { /** Percent of the games, or of the wins. */ themes: Record<Theme, number>; plays: Record<Side, (Record3 & { name: string })[]> }
/** How one player played, or, without a name, how everybody did. */
export function styleOf(games: MasterGame[], opening: (g: MasterGame) => string | undefined, name?: string): Style {
  const all: Record3 = { n: 0, won: 0, drawn: 0 };
  const count = Object.fromEntries(THEMES.map((x) => [x, 0])) as Record<Theme, number>;
  const plays = { w: new Map<string, Record3 & { name: string }>(), b: new Map<string, Record3 & { name: string }>() };
  for (const g of games) {
    for (const me of name ? [sideOf(g, name)] : (['w', 'b'] as const)) {
      add(all, g, me);
      for (const x of THEMES) if (shows(g, x, me)) count[x]++;
      const o = opening(g);
      if (o) { const r = plays[me].get(o) ?? { name: o, n: 0, won: 0, drawn: 0 }; add(r, g, me); plays[me].set(o, r); }
    }
  }
  const top = (side: Side) => [...plays[side].values()].sort((a, b) => b.n - a.n).slice(0, 3);
  return { ...all, themes: Object.fromEntries(THEMES.map((x) => [x, Math.round((count[x] / ((ofWins(x) ? all.won : all.n) || 1)) * 100)])) as Record<Theme, number>, plays: { w: top('w'), b: top('b') } };
}

/** Who to learn it from: the players who had it most often on that side, those who did no worse with it than everybody else first. */
export function specialists(hits: Hit[], side: Side, most = 5): (Record3 & { name: string })[] {
  const by = new Map<string, Record3 & { name: string }>();
  for (const { game } of hits) { const name = nameOf(side === 'w' ? game.white : game.black); const r = by.get(name) ?? { name, n: 0, won: 0, drawn: 0 }; add(r, game, side); by.set(name, r); }
  const all: Record3 = { n: 0, won: 0, drawn: 0 };
  for (const { game } of hits) add(all, game, side);
  const good = (r: Record3) => Number(score(r) >= score(all));
  return [...by.values()].sort((a, b) => good(b) - good(a) || b.n - a.n).slice(0, most);
}

/** Of each ten years in the library, the share of the games that had it. */
export function byDecade(all: MasterGame[], hits: Hit[]): { year: number; n: number; of: number; pct: number }[] {
  const tens = (g: MasterGame) => Math.floor(Number(g.year) / 10) * 10;
  const of = new Map<number, number>(), n = new Map<number, number>();
  for (const g of all) of.set(tens(g), (of.get(tens(g)) ?? 0) + 1);
  for (const { game } of hits) n.set(tens(game), (n.get(tens(game)) ?? 0) + 1);
  return [...of].sort((a, b) => a[0] - b[0]).map(([year, t]) => ({ year, n: n.get(year) ?? 0, of: t, pct: ((n.get(year) ?? 0) / t) * 100 }));
}

/** The best to learn from first: games with a story, then wins (of `side`, when it matters who) that are not too long to follow, by the players with the most games in the library. */
export function modelFirst(all: MasterGame[], hits: Hit[], side?: Side): Hit[] {
  const fame = new Map<string, number>();
  for (const g of all) for (const p of [nameOf(g.white), nameOf(g.black)]) fame.set(p, (fame.get(p) ?? 0) + 1);
  const rank = ({ game: g }: Hit) => (greatById(g.id) ? 1e6 : 0) + (g.result !== 'd' && g.moves.length <= 90 && (!side || g.result === side) ? 1e4 : 0) + (fame.get(nameOf(g.result === 'b' ? g.black : g.white)) ?? 0);
  return [...hits].sort((a, b) => rank(b) - rank(a));
}

/** What was played next from the position, the most popular first. */
export function nextMoves(hits: Hit[]): { uci: string; white: number; draws: number; black: number }[] {
  const by = new Map<string, { uci: string; white: number; draws: number; black: number }>();
  for (const { game, at: i } of hits) {
    const uci = game.moves[i];
    if (!uci) continue;
    const r = by.get(uci) ?? { uci, white: 0, draws: 0, black: 0 };
    r[game.result === 'w' ? 'white' : game.result === 'b' ? 'black' : 'draws']++;
    by.set(uci, r);
  }
  return [...by.values()].sort((a, b) => b.white + b.draws + b.black - a.white - a.draws - a.black);
}

/** Opening names by position, so a game that gets there by another road has the right name too. */
export function namer(lines: { name: string; uci: string[] }[]): (moves: string[]) => string | undefined {
  const book = new Map<number, string>();
  for (const l of lines) { const s = new Standing(START); l.uci.forEach((m) => s.play(m)); const known = book.get(s.key); if (!known || l.name.length < known.length) book.set(s.key, l.name); }
  const done = new WeakMap<string[], string | undefined>();
  return (moves) => {
    if (done.has(moves)) return done.get(moves);
    const s = new Standing(START);
    let name: string | undefined;
    for (const m of moves.slice(0, 40)) { s.play(m); name = book.get(s.key) ?? name; }
    done.set(moves, name);
    return name;
  };
}
