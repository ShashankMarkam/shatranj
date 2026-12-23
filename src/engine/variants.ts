import { Chess, type Square } from 'chess.js';

export const VARIANTS = ['standard', 'hill', 'checks', 'fog'] as const;
export type Variant = (typeof VARIANTS)[number];
export const isVariant = (v: string | null): v is Variant => !!v && (VARIANTS as readonly string[]).includes(v);

const HILL = new Set(['d4', 'e4', 'd5', 'e5']);
type Colour = 'w' | 'b';

/** Did `mover` just win by the variant's own rule? `sans` are all the moves of the game, White's first. */
export function variantWin(variant: Variant, chess: Chess, mover: Colour, sans: string[]): boolean {
  if (variant === 'hill') return [...HILL].some((s) => { const p = chess.get(s as Square); return p?.type === 'k' && p.color === mover; });
  if (variant === 'checks') return sans.filter((s, i) => i % 2 === (mover === 'w' ? 0 : 1) && /[+#]/.test(s)).length >= 3;
  return false;
}

/** Too little left for anyone to win? A lone king can still walk to the hill, and any piece besides the kings can still check. */
export function deadDraw(variant: Variant, chess: Chess): boolean {
  if (variant === 'hill' || !chess.isInsufficientMaterial()) return false;
  return variant !== 'checks' || chess.board().flat().filter(Boolean).length === 2;
}

function after(fen: string, sans: string[], uci: string): { chess: Chess; sans: string[] } | null {
  const chess = new Chess(fen);
  try {
    const m = chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    return { chess, sans: [...sans, m.san] };
  } catch {
    return null;
  }
}

/** The engine does not know these rules, so its choices are corrected: take a win, and never hand one over if it can be helped. */
export function variantMoves<T extends { uci: string; cp: number }>(variant: Variant, fen: string, sans: string[], cands: T[]): { win: string | null; cands: T[] } {
  if (variant !== 'hill' && variant !== 'checks') return { win: null, cands };
  const me = new Chess(fen).turn();
  const them: Colour = me === 'w' ? 'b' : 'w';
  const legal = new Chess(fen).moves({ verbose: true }).map((m) => m.lan);
  const winning = legal.find((uci) => { const n = after(fen, sans, uci); return n && variantWin(variant, n.chess, me, n.sans); });
  if (winning) return { win: winning, cands };
  const safe = (uci: string) => {
    const n = after(fen, sans, uci);
    if (!n) return false;
    return !n.chess.moves({ verbose: true }).some((m) => { const r = after(n.chess.fen(), n.sans, m.lan); return r && variantWin(variant, r.chess, them, r.sans); });
  };
  const ok = cands.filter((c) => safe(c.uci));
  if (ok.length) return { win: null, cands: ok };
  const other = legal.find(safe);
  return { win: other ?? null, cands };
}

/** Fog of war: the squares `you` cannot see. You see your pieces, what they attack and where your pawns can step. */
export function fogged(fen: string, you: Colour): Square[] {
  const chess = new Chess(fen);
  const hidden: Square[] = [];
  const dir = you === 'w' ? 1 : -1;
  const home = you === 'w' ? 2 : 7;
  const steps = new Set<string>();
  for (const row of chess.board()) {
    for (const p of row) {
      if (!p || p.color !== you || p.type !== 'p') continue;
      const file = p.square[0];
      const rank = Number(p.square[1]);
      const one = `${file}${rank + dir}` as Square;
      steps.add(one);
      if (rank === home && !chess.get(one)) steps.add(`${file}${rank + 2 * dir}`);
    }
  }
  for (const file of 'abcdefgh') {
    for (let rank = 1; rank <= 8; rank++) {
      const sq = `${file}${rank}` as Square;
      if (chess.get(sq)?.color !== you && !steps.has(sq) && !chess.isAttacked(sq, you)) hidden.push(sq);
    }
  }
  return hidden;
}
