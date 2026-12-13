import type { Arrow, HighlightKind } from '../chess/Board';
import type { Pose } from '../ui/Sheru';

/** What Sheru teaches before the first lesson of a unit: a few plain lines over one picture. Texts are `intro.<unit>.<n>`. */
export interface Intro {
  pose: Pose;
  fen: string;
  lines: 2 | 3;
  arrows?: Arrow[];
  highlights?: Record<string, HighlightKind[]>;
}

const fan = (from: string, tos: string[], tone: Arrow['tone'] = 'brand'): Arrow[] => tos.map((to) => ({ from, to, tone }));

export const INTROS: Record<string, Intro> = {
  'L1-U01': { pose: 'happy', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', lines: 3, highlights: { e4: ['selected'] } },
  'L1-U02': { pose: 'thoughtful', fen: '8/8/8/8/3R4/8/8/8 w - - 0 1', lines: 3, arrows: fan('d4', ['d8', 'd1', 'a4', 'h4']) },
  'L1-U03': { pose: 'thoughtful', fen: '8/8/8/8/3B4/8/8/8 w - - 0 1', lines: 3, arrows: fan('d4', ['a7', 'h8', 'a1', 'g1']) },
  'L1-U04': { pose: 'surprised', fen: '8/8/8/8/3Q4/8/8/8 w - - 0 1', lines: 3, arrows: fan('d4', ['d8', 'd1', 'a4', 'h4', 'a7', 'h8', 'a1', 'g1']) },
  'L1-U05': { pose: 'playful', fen: '8/8/8/8/3N4/8/8/8 w - - 0 1', lines: 3, highlights: Object.fromEntries(['c6', 'e6', 'b5', 'f5', 'b3', 'f3', 'c2', 'e2'].map((q) => [q, ['target' as const]])) },
  'L1-U06': { pose: 'serene', fen: '8/8/8/8/4K3/8/8/8 w - - 0 1', lines: 3, arrows: fan('e4', ['d5', 'e5', 'f5', 'd4', 'f4', 'd3', 'e3', 'f3']) },
  'L1-U07': { pose: 'happy', fen: '8/8/8/8/8/3p4/4P3/8 w - - 0 1', lines: 3, arrows: [{ from: 'e2', to: 'e4', tone: 'brand' }, { from: 'e2', to: 'd3', tone: 'right' }] },
  'L1-U08': { pose: 'confident', fen: '8/3p4/8/8/3R4/8/8/8 w - - 0 1', lines: 3, arrows: [{ from: 'd4', to: 'd7', tone: 'right' }] },
  'L1-U09': { pose: 'worried', fen: '4r3/8/8/8/8/8/8/4K3 w - - 0 1', lines: 3, arrows: [{ from: 'e8', to: 'e1', tone: 'brand' }] },
  'L1-U10': { pose: 'surprised', fen: 'R5k1/5ppp/8/8/8/8/8/6K1 b - - 0 1', lines: 3, arrows: [{ from: 'a8', to: 'g8', tone: 'brand' }] },
  'L1-U11': { pose: 'playful', fen: 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1', lines: 3, arrows: [{ from: 'e1', to: 'g1', tone: 'brand' }, { from: 'h1', to: 'f1', tone: 'muted' }] },
  'L1-U12': { pose: 'oops', fen: '7k/5Q2/6K1/8/8/8/8/8 b - - 0 1', lines: 3 },
  'L2-U01': { pose: 'thoughtful', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', lines: 3 },
  'L2-U02': { pose: 'worried', fen: '4k3/8/8/3p4/4Q3/8/8/4K3 w - - 0 1', lines: 3, arrows: [{ from: 'd5', to: 'e4', tone: 'muted' }] },
  'L2-U03': { pose: 'confident', fen: '6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', lines: 3, arrows: [{ from: 'a1', to: 'a8', tone: 'right' }] },
  'L2-U04': { pose: 'serene', fen: '8/8/8/4k3/8/8/1Q6/4K3 w - - 0 1', lines: 3 },
  'L2-U05': { pose: 'thoughtful', fen: '8/8/8/4k3/8/8/8/R3K3 w - - 0 1', lines: 3 },
  'L2-U06': { pose: 'happy', fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3', lines: 3, highlights: { d4: ['target'], d5: ['target'], e5: ['target'], e4: ['target'] } },
  'L2-U07': { pose: 'happy', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', lines: 3, arrows: [{ from: 'g1', to: 'f3', tone: 'right' }] },
  'L3-U01': { pose: 'surprised', fen: 'r3k3/2N5/8/8/8/8/8/4K3 b - - 0 1', lines: 3, arrows: [{ from: 'c7', to: 'e8', tone: 'muted' }, { from: 'c7', to: 'a8', tone: 'muted' }] },
  'L3-U02': { pose: 'thoughtful', fen: '4k3/4n3/8/8/8/8/8/4R1K1 b - - 0 1', lines: 3, arrows: [{ from: 'e1', to: 'e8', tone: 'muted' }] },
  'L3-U03': { pose: 'playful', fen: '4q3/8/8/8/4k3/8/8/4R1K1 b - - 0 1', lines: 3, arrows: [{ from: 'e1', to: 'e4', tone: 'muted' }, { from: 'e4', to: 'e8', tone: 'right' }] },
  'L3-U04': { pose: 'surprised', fen: '4k3/8/8/8/4N3/8/8/4R1K1 w - - 0 1', lines: 3, arrows: [{ from: 'e4', to: 'd6', tone: 'right' }, { from: 'e1', to: 'e8', tone: 'muted' }] },
  'L3-U05': { pose: 'cheer', fen: '4k3/8/3N4/8/8/8/8/4R1K1 b - - 0 1', lines: 3, arrows: [{ from: 'd6', to: 'e8', tone: 'muted' }, { from: 'e1', to: 'e8', tone: 'muted' }] },
  'L3-U06': { pose: 'thoughtful', fen: '6k1/5ppp/8/8/8/8/R7/R5K1 w - - 0 1', lines: 3, arrows: [{ from: 'a2', to: 'a7', tone: 'right' }] },
  'L3-U07': { pose: 'confident', fen: 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4', lines: 3, arrows: [{ from: 'h5', to: 'f7', tone: 'right' }, { from: 'c4', to: 'f7', tone: 'right' }] },
};

/** The unit whose intro belongs before this lesson, if it is the unit's first lesson. */
export function introUnitFor(lessonId: string): string | null {
  const m = /^(L\d+-U\d+)-01$/.exec(lessonId);
  return m && INTROS[m[1]] ? m[1] : null;
}
