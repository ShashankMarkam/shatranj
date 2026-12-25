import type { Arrow, HighlightKind } from '../chess/Board';

/** What Sheru teaches before the first lesson of a unit: one or two short sentences under one picture. Texts are `intro.<unit>`. */
export interface Intro {
  fen: string;
  arrows?: Arrow[];
  highlights?: Record<string, HighlightKind[]>;
  orientation?: 'white' | 'black';
}

const fan = (from: string, tos: string[], tone: Arrow['tone'] = 'brand'): Arrow[] => tos.map((to) => ({ from, to, tone }));

export const INTROS: Record<string, Intro> = {
  'L1-U01': { fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', highlights: { e4: ['selected'] } },
  'L1-U02': { fen: '8/8/8/8/3R4/8/8/8 w - - 0 1', arrows: fan('d4', ['d8', 'd1', 'a4', 'h4']) },
  'L1-U03': { fen: '8/8/8/8/3B4/8/8/8 w - - 0 1', arrows: fan('d4', ['a7', 'h8', 'a1', 'g1']) },
  'L1-U04': { fen: '8/8/8/8/3Q4/8/8/8 w - - 0 1', arrows: fan('d4', ['d8', 'd1', 'a4', 'h4', 'a7', 'h8', 'a1', 'g1']) },
  'L1-U05': { fen: '8/8/8/8/3N4/8/8/8 w - - 0 1', highlights: Object.fromEntries(['c6', 'e6', 'b5', 'f5', 'b3', 'f3', 'c2', 'e2'].map((q) => [q, ['target' as const]])) },
  'L1-U06': { fen: '8/8/8/8/4K3/8/8/8 w - - 0 1', arrows: fan('e4', ['d5', 'e5', 'f5', 'd4', 'f4', 'd3', 'e3', 'f3']) },
  'L1-U07': { fen: '8/8/8/8/8/3p4/4P3/8 w - - 0 1', arrows: [{ from: 'e2', to: 'e4', tone: 'brand' }, { from: 'e2', to: 'd3', tone: 'right' }] },
  'L1-U08': { fen: '8/3p4/8/8/3R4/8/8/8 w - - 0 1', arrows: [{ from: 'd4', to: 'd7', tone: 'right' }] },
  'L1-U09': { fen: '4r3/8/8/8/8/8/8/4K3 w - - 0 1', arrows: [{ from: 'e8', to: 'e1', tone: 'brand' }] },
  'L1-U10': { fen: 'R5k1/5ppp/8/8/8/8/8/6K1 b - - 0 1', arrows: [{ from: 'a8', to: 'g8', tone: 'brand' }] },
  'L1-U11': { fen: 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1', arrows: [{ from: 'e1', to: 'g1', tone: 'brand' }, { from: 'h1', to: 'f1', tone: 'muted' }] },
  'L1-U12': { fen: '7k/5Q2/6K1/8/8/8/8/8 b - - 0 1' },
  'L2-U01': { fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1' },
  'L2-U02': { fen: '4k3/8/8/3p4/4Q3/8/8/4K3 w - - 0 1', arrows: [{ from: 'd5', to: 'e4', tone: 'muted' }] },
  'L2-U03': { fen: '6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', arrows: [{ from: 'a1', to: 'a8', tone: 'right' }] },
  'L2-U04': { fen: '8/8/8/4k3/8/8/1Q6/4K3 w - - 0 1' },
  'L2-U05': { fen: '8/8/8/4k3/8/8/8/R3K3 w - - 0 1' },
  'L2-U06': { fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3', highlights: { d4: ['target'], d5: ['target'], e5: ['target'], e4: ['target'] } },
  'L2-U07': { fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', arrows: [{ from: 'g1', to: 'f3', tone: 'right' }] },
  'L3-U01': { fen: 'r3k3/2N5/8/8/8/8/8/4K3 b - - 0 1', arrows: [{ from: 'c7', to: 'e8', tone: 'muted' }, { from: 'c7', to: 'a8', tone: 'muted' }] },
  'L3-U02': { fen: '4k3/4n3/8/8/8/8/8/4R1K1 b - - 0 1', arrows: [{ from: 'e1', to: 'e8', tone: 'muted' }] },
  'L3-U03': { fen: '4q3/8/8/8/4k3/8/8/4R1K1 b - - 0 1', arrows: [{ from: 'e1', to: 'e4', tone: 'muted' }, { from: 'e4', to: 'e8', tone: 'right' }] },
  'L3-U04': { fen: '4k3/8/8/8/4N3/8/8/4R1K1 w - - 0 1', arrows: [{ from: 'e4', to: 'd6', tone: 'right' }, { from: 'e1', to: 'e8', tone: 'muted' }] },
  'L3-U05': { fen: '4k3/8/3N4/8/8/8/8/4R1K1 b - - 0 1', arrows: [{ from: 'd6', to: 'e8', tone: 'muted' }, { from: 'e1', to: 'e8', tone: 'muted' }] },
  'L3-U06': { fen: '6k1/5ppp/8/8/8/8/R7/R5K1 w - - 0 1', arrows: [{ from: 'a2', to: 'a7', tone: 'right' }] },
  'L3-U07': { fen: 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4', arrows: [{ from: 'h5', to: 'f7', tone: 'right' }, { from: 'c4', to: 'f7', tone: 'right' }] },
  'L4-U01': { fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', arrows: [{ from: 'd1', to: 'd8', tone: 'right' }] },
  'L4-U02': { fen: '6k1/8/5n2/3b2B1/8/8/8/3R2K1 w - - 0 1', arrows: [{ from: 'g5', to: 'f6', tone: 'right' }, { from: 'f6', to: 'd5', tone: 'muted' }, { from: 'd1', to: 'd5', tone: 'muted' }] },
  'L4-U03': { fen: '2r3k1/5ppp/8/2q5/8/2Q5/5PPP/3R2K1 w - - 0 1', arrows: [{ from: 'd1', to: 'd8', tone: 'right' }, { from: 'c3', to: 'c5', tone: 'muted' }] },
  'L4-U04': { fen: '6k1/4q1p1/8/4N3/8/8/5PP1/6KR w - - 0 1', arrows: [{ from: 'h1', to: 'h8', tone: 'right' }, { from: 'e5', to: 'g6', tone: 'muted' }] },
  'L4-U05': { fen: '6k1/5ppp/8/8/8/8/bPP5/2K4R w - - 0 1', arrows: [{ from: 'b2', to: 'b3', tone: 'right' }] },
  'L4-U06': { fen: '8/8/8/P6k/8/8/8/K7 w - - 0 1', arrows: [{ from: 'a5', to: 'a6', tone: 'right' }, { from: 'h5', to: 'a8', tone: 'muted' }] },
  'L5-U01': { fen: '6k1/5ppp/8/8/8/2b5/1P3PPP/3R2K1 w - - 0 1', arrows: [{ from: 'd1', to: 'd8', tone: 'right' }, { from: 'b2', to: 'c3', tone: 'muted' }] },
  'L5-U02': { fen: '5rk1/5pp1/6P1/8/8/8/5PP1/3Q2KR w - - 0 1', arrows: [{ from: 'h1', to: 'h8', tone: 'right' }, { from: 'd1', to: 'h5', tone: 'muted' }] },
  'L5-U03': { fen: '8/7Q/8/4k3/6P1/8/8/3R2K1 w - - 0 1', arrows: [{ from: 'h7', to: 'f5', tone: 'right' }, { from: 'd1', to: 'd8', tone: 'muted' }] },
  'L5-U04': { fen: '3r2k1/5ppp/8/8/8/8/Q4PPP/6K1 w - - 0 1', arrows: [{ from: 'h2', to: 'h3', tone: 'right' }, { from: 'd8', to: 'd1', tone: 'muted' }] },
  'L5-U05': { fen: '8/5k2/8/Pr6/8/8/6K1/3R4 w - - 0 1', arrows: [{ from: 'd1', to: 'a1', tone: 'right' }] },
  'L5-U06': { fen: '8/2k5/2b5/1p1p4/1P1P4/3BK3/8/8 w - - 0 1', arrows: [{ from: 'd3', to: 'b5', tone: 'muted' }], highlights: { b5: ['target'], d5: ['target'] } },
  'L6-U01': { fen: '5r1k/6pp/7N/8/8/1Q6/6PP/6K1 w - - 0 1', arrows: [{ from: 'b3', to: 'g8', tone: 'right' }, { from: 'h6', to: 'f7', tone: 'muted' }] },
  'L6-U02': { fen: '5rk1/5ppp/8/8/8/3Q4/2B2PPP/6K1 w - - 0 1', arrows: [{ from: 'd3', to: 'h7', tone: 'right' }, { from: 'c2', to: 'h7', tone: 'muted' }] },
  'L6-U03': { fen: '8/P5k1/8/8/2P5/2N5/6b1/1K6 w - - 0 1', arrows: [{ from: 'c3', to: 'd5', tone: 'right' }, { from: 'g2', to: 'a8', tone: 'muted' }] },
  'L6-U04': { fen: '3r2k1/3q1ppp/8/8/8/8/3Q1PPP/3R2K1 w - - 0 1', arrows: [{ from: 'd2', to: 'd7', tone: 'right' }, { from: 'd1', to: 'd8', tone: 'muted' }] },
  'L6-U05': { fen: '2r3k1/2P2ppp/8/8/8/8/5PPP/2R3K1 w - - 0 1', arrows: [{ from: 'c7', to: 'c8', tone: 'muted' }], highlights: { c8: ['target'] } },
  'L6-U06': { fen: '6k1/5pp1/8/P7/8/8/1Q3PP1/3q2K1 w - - 0 1', arrows: [{ from: 'g1', to: 'h2', tone: 'right' }, { from: 'd1', to: 'g1', tone: 'muted' }] },
  'L7-U01': { fen: '7k/8/5K2/8/8/8/8/R7 w - - 0 1', arrows: [{ from: 'f6', to: 'f7', tone: 'right' }, { from: 'a1', to: 'h1', tone: 'muted' }] },
  'L7-U02': { fen: '5r1k/6pp/8/6N1/2Q5/8/6PP/6K1 w - - 0 1', arrows: [{ from: 'g5', to: 'f7', tone: 'right' }, { from: 'f7', to: 'h6', tone: 'muted' }, { from: 'c4', to: 'g8', tone: 'muted' }] },
  'L7-U03': { fen: '4k3/8/4K3/8/4P3/8/8/8 w - - 0 1', arrows: [{ from: 'e4', to: 'e5', tone: 'right' }, { from: 'e8', to: 'd8', tone: 'muted' }, { from: 'e8', to: 'f8', tone: 'muted' }] },
  'L7-U04': { fen: '2kr4/3p4/2p5/8/5B2/8/4B3/6K1 w - - 0 1', arrows: [{ from: 'e2', to: 'a6', tone: 'right' }, { from: 'f4', to: 'b8', tone: 'muted' }] },
  'L7-U05': { fen: '7k/6pp/8/8/2Q5/8/rq4PP/4R1K1 w - - 0 1', arrows: [{ from: 'e1', to: 'e8', tone: 'right' }, { from: 'c4', to: 'g8', tone: 'muted' }] },
  'L7-U06': { fen: '7k/8/5KQ1/8/8/8/8/8 w - - 0 1', arrows: [{ from: 'g6', to: 'g7', tone: 'right' }] },
  // from here on: positions from the puzzle data, with the first moves of their solution
  'L8-U01': { fen: '6k1/6B1/5K1P/5R2/8/6q1/8/8 w - - 18 67', arrows: [{ from: 'h6', to: 'h7', tone: 'right' }, { from: 'f5', to: 'h5', tone: 'muted' }] },
  'L8-U02': { fen: '8/8/5q2/7p/3RP2k/3K4/8/8 w - - 6 52', arrows: [{ from: 'e4', to: 'e5', tone: 'right' }, { from: 'd4', to: 'h4', tone: 'muted' }, { from: 'e5', to: 'f6', tone: 'muted' }] },
  'L8-U03': { fen: '8/8/8/P7/6p1/1K3k2/8/8 w - - 1 50', arrows: [{ from: 'a5', to: 'a6', tone: 'right' }, { from: 'a6', to: 'a8', tone: 'muted' }, { from: 'g4', to: 'g1', tone: 'muted' }] },
  'L8-U04': { fen: '8/4rk2/3K4/8/8/8/7R/8 w - - 1 55', arrows: [{ from: 'h2', to: 'h7', tone: 'right' }, { from: 'h7', to: 'e7', tone: 'muted' }] },
  'L8-U05': { fen: '8/8/2p5/1kPK4/8/8/8/8 w - - 0 62', arrows: [{ from: 'd5', to: 'd6', tone: 'right' }, { from: 'd6', to: 'c6', tone: 'muted' }] },
  'L8-U06': { fen: '6k1/7R/5PK1/7p/8/5r2/8/8 w - - 1 63', arrows: [{ from: 'f6', to: 'f7', tone: 'right' }, { from: 'h7', to: 'h8', tone: 'muted' }] },
  'L9-U01': { fen: '8/1b2rpk1/3R3p/1N5P/1P2nR2/1B3K2/2P5/8 b - - 0 32', arrows: [{ from: 'e4', to: 'd6', tone: 'right' }, { from: 'd6', to: 'b5', tone: 'muted' }, { from: 'b7', to: 'f3', tone: 'muted' }], orientation: 'black' },
  'L9-U02': { fen: '8/8/1R6/8/6p1/1b6/p2K4/k7 w - - 14 80', arrows: [{ from: 'b6', to: 'b3', tone: 'right' }, { from: 'd2', to: 'c2', tone: 'muted' }] },
  'L9-U03': { fen: '8/8/3K2Q1/6n1/5rkp/8/8/8 b - - 1 81', arrows: [{ from: 'f4', to: 'f6', tone: 'right' }, { from: 'g5', to: 'e4', tone: 'muted' }, { from: 'e4', to: 'f6', tone: 'muted' }], orientation: 'black' },
  'L9-U04': { fen: '8/8/1k6/1p6/1pPK4/P7/8/8 w - - 0 49', arrows: [{ from: 'c4', to: 'c5', tone: 'right' }, { from: 'a3', to: 'b4', tone: 'muted' }] },
  'L9-U05': { fen: '3K4/8/4k3/p7/P7/8/8/8 b - - 2 56', arrows: [{ from: 'e6', to: 'd6', tone: 'right' }, { from: 'd6', to: 'c5', tone: 'muted' }, { from: 'c5', to: 'b4', tone: 'muted' }], orientation: 'black' },
  'L9-U06': { fen: '8/8/8/4p3/5k2/3K2p1/8/5B2 b - - 3 50', arrows: [{ from: 'f4', to: 'f3', tone: 'right' }, { from: 'f3', to: 'f2', tone: 'muted' }], orientation: 'black' },
  'L10-U01': { fen: '8/p7/8/5K2/8/1P6/Pk6/8 b - - 2 50', arrows: [{ from: 'a7', to: 'a5', tone: 'right' }, { from: 'b2', to: 'b3', tone: 'muted' }], orientation: 'black' },
  'L10-U02': { fen: '2r2rk1/2p1Rpp1/6p1/p2p2q1/1pP2RP1/1P2QP2/P1K5/8 w - - 0 31', arrows: [{ from: 'f4', to: 'f7', tone: 'right' }, { from: 'e7', to: 'g7', tone: 'muted' }] },
  'L10-U03': { fen: '8/8/8/3K1p2/5P1k/8/8/8 w - - 2 56', arrows: [{ from: 'd5', to: 'e6', tone: 'right' }, { from: 'e6', to: 'e5', tone: 'muted' }] },
  'L10-U04': { fen: '1r4QQ/8/8/8/8/6PK/8/1kq5 b - - 2 56', arrows: [{ from: 'c1', to: 'h1', tone: 'right' }, { from: 'h1', to: 'h8', tone: 'muted' }], orientation: 'black' },
  'L10-U05': { fen: '8/8/8/k2p4/1q6/3Q3P/3K4/8 w - - 3 64', arrows: [{ from: 'd3', to: 'c3', tone: 'right' }, { from: 'h3', to: 'h8', tone: 'muted' }] },
  'L10-U06': { fen: '8/6p1/8/5k1p/5P1P/5K2/8/8 b - - 0 56', arrows: [{ from: 'g7', to: 'g6', tone: 'right' }, { from: 'f5', to: 'e4', tone: 'muted' }], orientation: 'black' },
};

/** The unit whose intro belongs before this lesson, if it is the unit's first lesson. */
export function introUnitFor(lessonId: string): string | null {
  const m = /^(L\d+-U\d+)-01$/.exec(lessonId);
  return m && INTROS[m[1]] ? m[1] : null;
}
