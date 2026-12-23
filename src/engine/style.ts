import { Chess } from 'chess.js';
import { looseAfter } from '../chess/nudge';
import type { Candidate } from './bots';

/**
 * What makes a bot feel like a person and not an engine with a dial: how it likes to play, how long it thinks,
 * and when it slips. No model: it shapes the choice among the engine's own near-equal moves.
 */
export interface Style {
  /** Likes captures and checks (0 to 1). */
  attack: number;
  /** Avoids giving pieces away (0 to 1). */
  safety: number;
  /** Plays tighter once the board is thin, looser while the pieces are still on. */
  endgame: boolean;
  /** Thinking time multiplier: above 1 is slower. */
  pace: number;
}

export const STYLES: Record<string, Style> = {
  meera: { attack: 0.1, safety: 1, endgame: false, pace: 1.25 }, // plays safe, rarely blunders
  rohan: { attack: 1, safety: 0.2, endgame: false, pace: 0.75 }, // loves attacking the king
  dev: { attack: 0.3, safety: 0.6, endgame: true, pace: 1 }, // strong in endgames
  anaya: { attack: 0.8, safety: 0.5, endgame: false, pace: 0.85 }, // tactical and sharp
  tara: { attack: 0.6, safety: 0.1, endgame: false, pace: 0.8 },
  kabir: { attack: 0.2, safety: 0.4, endgame: false, pace: 1.1 },
  noor: { attack: 0.2, safety: 0.8, endgame: false, pace: 1.15 },
  leo: { attack: 0.9, safety: 0.4, endgame: false, pace: 0.8 },
  omar: { attack: 0.3, safety: 0.9, endgame: true, pace: 1.1 },
  ines: { attack: 0.5, safety: 0.6, endgame: false, pace: 0.9 },
  viktor: { attack: 0.2, safety: 0.7, endgame: true, pace: 1.2 },
  zoya: { attack: 0.7, safety: 0.6, endgame: true, pace: 0.9 },
};
export const NEUTRAL: Style = { attack: 0.3, safety: 0.5, endgame: false, pace: 1 };
export const styleOf = (botId: string): Style => STYLES[botId] ?? NEUTRAL;

const piecesLeft = (fen: string) => (fen.split(' ')[0].match(/[a-z]/gi) ?? []).length;

interface Feel { capture: boolean; check: boolean; loose: boolean }
function feel(fen: string, uci: string): Feel {
  try {
    const m = new Chess(fen).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    return { capture: !!m.captured, check: /[+#]/.test(m.san), loose: !!looseAfter(fen, uci) };
  } catch {
    return { capture: false, check: false, loose: false };
  }
}

/** The chance of a slip, shaped by the bot's style, the stage of the game and the clock. */
export function slipFor(base: number, style: Style, fen: string, lowClock: boolean): number {
  let p = base;
  if (style.endgame) p *= piecesLeft(fen) <= 12 ? 0.4 : 1.3;
  if (lowClock) p *= 1.5;
  // the beginner bots start above 0.6; the ceiling must not flatten them into one
  return Math.min(Math.max(0.6, base), p);
}

/**
 * Choose the bot's move from candidates sorted best-first. A slip (a clearly weaker move, never a disaster) happens
 * with the style-adjusted chance; otherwise it picks among the near-best moves, leaning toward what its style likes.
 * Early on the pool is wider, so games do not all start the same way.
 */
export function pickStyled(
  fen: string,
  cands: Candidate[],
  slipChance: number,
  style: Style,
  ply: number,
  rand: () => number,
  lowClock = false,
): string | null {
  if (!cands.length) return null;
  const best = cands[0];
  if (cands.length === 1) return best.uci;
  if (rand() < slipFor(slipChance, style, fen, lowClock)) {
    const ok = cands.slice(1).filter((c) => best.cp - c.cp <= 300);
    const pool = ok.length ? ok : [best];
    return pool[Math.floor(rand() * pool.length) % pool.length].uci;
  }
  const tolerance = ply < 10 ? 35 : 12;
  const pool = cands.filter((c) => best.cp - c.cp <= tolerance);
  const weights = pool.map((c) => {
    const f = feel(fen, c.uci);
    return Math.max(0.05, 1 + style.attack * (f.capture || f.check ? 1.5 : 0) + style.safety * (f.loose ? -0.95 : 0.3));
  });
  let roll = rand() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < pool.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return pool[i].uci;
  }
  return pool[pool.length - 1].uci;
}

/** How long the bot "thinks", in ms: quick for a recapture or when short of time, slower in busy positions. */
export function thinkDelay(style: Style, fen: string, uci: string | null, lastUci: string | undefined, rand: () => number, lowClock: boolean): number {
  const busy = Math.min(1, new Chess(fen).moves().length / 40);
  const recapture = !!uci && !!lastUci && uci.slice(2, 4) === lastUci.slice(2, 4) && feel(fen, uci).capture;
  let ms = recapture ? 350 + rand() * 250 : 550 + busy * 1400 * (0.4 + rand() * 0.9);
  ms *= style.pace;
  if (lowClock) ms *= 0.5;
  return Math.round(Math.max(250, Math.min(3000, ms)));
}
