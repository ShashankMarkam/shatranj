import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { playUci, toUci } from '../../src/chess/moves';
import { parseShelf, type MasterGame } from '../../src/library/library';
import { byDecade, find, modelFirst, namer, nextMoves, score, shows, specialists, styleOf, themesOf } from '../../src/library/search';

const shelf = (id: string) => parseShelf(id, readFileSync(`public/library/v1/${id}.txt`, 'utf8'));
const uci = (sans: string) => { const c = new Chess(); return sans.split(' ').map((s) => toUci(c.move(s))); };
const game = (moves: string[], more: Partial<MasterGame> = {}): MasterGame => ({ id: 'x', white: 'Ann', black: 'Bob', year: '1972', round: '', result: 'w', whiteElo: 0, blackElo: 0, moves, ...more });

describe('finding a position in the library', () => {
  it('agrees with the rules of chess after every move of a whole match', () => {
    for (const g of shelf('wc1972').slice(0, 8)) {
      const c = new Chess();
      const first = new Map([[c.fen().split(' ').slice(0, 2).join(' '), 0]]);
      g.moves.forEach((m, i) => { playUci(c, m); const k = c.fen().split(' ').slice(0, 2).join(' '); if (!first.has(k)) first.set(k, i + 1); });
      for (const [fen, at] of first) expect(find([g], fen)).toMatchObject([{ at }]);
    }
  });
  it('follows castling both ways, en passant and promotion', () => {
    const castled = uci('e4 e5 Nf3 Nc6 Bc4 d6 O-O Bd7 d3 Qe7 Nc3 O-O-O');
    const passed = uci('e4 Nf6 e5 d5 exd6 Nc6 dxc7 Nd7 cxd8=N');
    for (const moves of [castled, passed]) {
      const c = new Chess();
      for (const m of moves) playUci(c, m);
      expect(find([game(moves)], c.fen())).toMatchObject([{ at: moves.length }]);
    }
  });
  it('tells the side to move apart, and finds the same position by another road', () => {
    const a = game(uci('d4 Nf6 c4')), b = game(uci('c4 Nf6 d4'));
    const c = new Chess(); for (const m of a.moves) playUci(c, m);
    expect(find([a, b], c.fen())).toHaveLength(2);
    expect(find([a, b], c.fen().replace(' b ', ' w '))).toHaveLength(0);
  });
  it('finds the same pawns whatever the pieces do, the longest-lasting first', () => {
    const brief = game(uci('e4 e5 d4')), long = game(uci('e4 e5 Nf3 Nc6 Bb5 Nf6'));
    const hits = find([brief, long], 'k7/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/K7 b - - 0 1', true);
    expect(hits.map((h) => [h.game, h.at])).toEqual([[long, 2], [brief, 2]]);
  });
});

describe('what a game is an example of', () => {
  it('knows quick wins, castling on opposite wings and queens off early', () => {
    const g = game(uci('e4 e5 Nf3 Nc6 Bc4 d6 O-O Bd7 d3 Qe7 Nc3 O-O-O'));
    expect([...themesOf(g)]).toEqual(['short', 'opposite']);
    expect(shows(g, 'short', 'w')).toBe(true);
    expect(shows(g, 'short', 'b')).toBe(false);
    expect(themesOf(game(uci('e4 e5 d4 exd4 Qxd4 Nc6 Qe5+ Nxe5'), { result: 'd' })).has('queens')).toBe(false);
    expect(themesOf(game(uci('d4 e5 dxe5 d6 exd6 Qxd6 Qxd6 cxd6'), { result: 'd' })).has('queens')).toBe(true);
  });
  it('sees a win with less on the board, and not just an exchange in progress', () => {
    const [, , , , , six] = shelf('wc1972');
    expect(themesOf(six).has('less')).toBe(false);
    const legal = game(uci('e4 e5 Nf3 d6 Bc4 Bg4 Nc3 g6 Nxe5 Bxd1 Bxf7+ Ke7 Nd5#'));
    expect(themesOf(legal).has('less')).toBe(false); // a queen down for only four half moves
  });
});

describe('players, openings and the years', () => {
  const games = [game(uci('e4 c5'), { result: 'w' }), game(uci('e4 c5 Nf3'), { result: 'd', year: '1981' }), game(uci('d4 d5'), { white: 'Bob', black: 'Ann', result: 'b', year: '1984' })];
  const opening = (g: MasterGame) => (g.moves[0] === 'e2e4' ? 'Sicilian Defense' : 'Closed Game');
  it('adds up one player, and everybody', () => {
    const ann = styleOf(games, opening, 'Ann');
    expect([ann.n, ann.won, ann.drawn, score(ann)]).toEqual([3, 2, 1, 83]);
    expect(ann.plays.w).toEqual([{ name: 'Sicilian Defense', n: 2, won: 1, drawn: 1 }]);
    expect(styleOf(games, opening)).toMatchObject({ n: 6, won: 2, drawn: 2 });
  });
  it('shows the share of each decade and who played it', () => {
    const hits = find(games, 'rnbqkbnr/pp1ppppp/8/2p5/4P3/8/PPPP1PPP/RNBQKBNR w');
    expect(byDecade(games, hits).map((d) => [d.year, d.pct])).toEqual([[1970, 100], [1980, 50]]);
    expect(specialists(hits, 'b')).toEqual([{ name: 'Bob', n: 2, won: 0, drawn: 1 }]);
    const often = Array.from({ length: 3 }, () => ({ game: game([], { white: 'Lots', result: 'b' }), at: 0 }));
    expect(specialists([...often, { game: game([], { white: 'Good' }), at: 0 }], 'w').map((p) => p.name)).toEqual(['Good', 'Lots']);
    expect(modelFirst(games, hits, 'w')[0].game.result).toBe('w');
    expect(nextMoves(hits)).toEqual([{ uci: 'g1f3', white: 0, draws: 1, black: 0 }]);
  });
  it('names an opening by its position', () => {
    const name = namer([{ name: 'Queen\'s Gambit', uci: uci('d4 d5 c4') }, { name: 'English Opening', uci: uci('c4') }]);
    expect(name(uci('c4 d5 d4'))).toBe('Queen\'s Gambit');
    expect(name(uci('c4 c6'))).toBe('English Opening');
    expect(name(uci('f4'))).toBeUndefined();
  });
});
