import { Chess } from 'chess.js';
import { encodePlanes, moveNames } from './encode';

/** The networks that ship: each was trained on human games at about this Lichess rating (Maia, CSSLab, University of Toronto). */
export const LEVELS = [1100, 1500, 1900] as const;
export type MaiaLevel = (typeof LEVELS)[number];

/** The network closest to a bot's rating, or none below 1000, where a Maia network would play too well for the bot. */
export function maiaLevel(rating: number): MaiaLevel | null {
  if (rating < 1000) return null;
  return LEVELS.reduce((best, l) => (Math.abs(l - rating) < Math.abs(best - rating) ? l : best));
}

/** Softmax over the legal moves, then draw one. Moves under 1% are dropped so a bot never plays a freak move. */
export function pickFromLogits(logits: Float32Array, names: { uci: string; index: number }[], rand: () => number): string | null {
  if (!names.length) return null;
  const top = Math.max(...names.map((n) => logits[n.index]));
  const weights = names.map((n) => Math.exp(logits[n.index] - top));
  const total = weights.reduce((a, b) => a + b, 0);
  const kept = names.map((n, i) => ({ uci: n.uci, w: weights[i] })).filter((m) => m.w / total >= 0.01);
  let roll = rand() * kept.reduce((a, m) => a + m.w, 0);
  for (const m of kept) { roll -= m.w; if (roll <= 0) return m.uci; }
  return kept[kept.length - 1].uci;
}

/** Every position of a game from the standard start, oldest first, given its moves in UCI. */
export function historyOf(ucis: string[]): string[] {
  const c = new Chess();
  const out = [c.fen()];
  for (const u of ucis) { c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); out.push(c.fen()); }
  return out;
}

/** A Maia network running in its own worker, so thinking never freezes the board. */
export class Maia {
  private worker: Worker;
  private waiting = new Map<number, (l: Float32Array) => void>();
  private next = 0;

  private constructor(worker: Worker) {
    this.worker = worker;
    worker.addEventListener('message', (e: MessageEvent<{ type: string; id?: number; logits?: Float32Array }>) => {
      if (e.data.type === 'logits' && e.data.id !== undefined) { this.waiting.get(e.data.id)?.(e.data.logits!); this.waiting.delete(e.data.id); }
    });
  }

  /** Download (once, then cached) and prepare a network. Rejects if it cannot, so the caller can fall back to Stockfish. */
  static load(level: MaiaLevel): Promise<Maia> {
    return new Promise((resolve, reject) => {
      const worker = new Worker(new URL('./maia.worker.ts', import.meta.url), { type: 'module' });
      const fail = (why: string) => { worker.terminate(); reject(new Error(why)); };
      const timer = setTimeout(() => fail('timeout'), 30_000);
      worker.addEventListener('message', function once(e: MessageEvent<{ type: string; message?: string }>) {
        if (e.data.type === 'ready') { clearTimeout(timer); worker.removeEventListener('message', once); resolve(new Maia(worker)); }
        else if (e.data.type === 'error') { clearTimeout(timer); fail(e.data.message ?? 'error'); }
      });
      worker.addEventListener('error', () => { clearTimeout(timer); fail('worker'); });
      worker.postMessage({ type: 'load', url: `${import.meta.env.BASE_URL}engine/maia-${level}.pb.gz` });
    });
  }

  /** The move a person at this level might play, or null if there is none. Rejects if the worker stops answering. */
  async move(history: string[], rand: () => number): Promise<string | null> {
    const names = moveNames(history[history.length - 1]);
    if (!names.length) return null;
    const id = this.next++;
    const planes = encodePlanes(history, true);
    const logits = await new Promise<Float32Array>((resolve, reject) => {
      const timer = setTimeout(() => { this.waiting.delete(id); reject(new Error('timeout')); }, 10_000);
      this.waiting.set(id, (l) => { clearTimeout(timer); resolve(l); });
      this.worker.postMessage({ type: 'eval', id, planes }, [planes.buffer]);
    });
    return pickFromLogits(logits, names, rand);
  }

  destroy(): void { this.worker.terminate(); }
}
