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
};

/** The unit whose intro belongs before this lesson, if it is the unit's first lesson. */
export function introUnitFor(lessonId: string): string | null {
  const m = /^(L\d+-U\d+)-01$/.exec(lessonId);
  return m && INTROS[m[1]] ? m[1] : null;
}
