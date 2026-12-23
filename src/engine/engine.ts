import { parseInfo, toWhite, type Score } from './score';
import { saverOn } from '../prefs/device';

export interface SearchLine {
  uci: string;
  /** From the side to move's point of view. */
  score: Score;
  depth: number;
  pv: string[];
}

export interface SearchOptions {
  movetime: number;
  /** Stop after this many positions, so the same search gives the same answer each time. `movetime` stays the limit on slow devices. */
  nodes?: number;
  multiPv?: number;
  options?: Record<string, string | number | boolean>;
}

/** Stockfish (GPL-3.0) in a Web Worker, from the unmodified files in public/engine/.
 *  Commands are serialised, so one search runs at a time; `stop()` ends the current one early. */
export class Engine {
  private worker: Worker;
  private listeners = new Set<(line: string) => void>();
  private chain: Promise<unknown> = Promise.resolve();
  private dead = false;
  readonly ready: Promise<void>;

  constructor() {
    this.worker = new Worker(`${import.meta.env.BASE_URL}engine/stockfish.js`);
    this.worker.onmessage = (e) => {
      const line = String(e.data);
      for (const l of [...this.listeners]) l(line);
    };
    this.ready = new Promise<void>((resolve, reject) => {
      this.worker.onerror = (e) => reject(new Error(e.message || 'engine failed to start'));
      this.send('uci');
      this.waitFor((l) => l === 'uciok').then(() => resolve(), reject);
    });
  }

  private send(cmd: string) {
    if (!this.dead) this.worker.postMessage(cmd);
  }

  private waitFor(match: (line: string) => boolean): Promise<string> {
    return new Promise((resolve) => {
      const fn = (line: string) => {
        if (match(line)) {
          this.listeners.delete(fn);
          resolve(line);
        }
      };
      this.listeners.add(fn);
    });
  }

  private async sync() {
    this.send('isready');
    await this.waitFor((l) => l === 'readyok');
  }

  private queue<T>(job: () => Promise<T>): Promise<T> {
    const run = this.chain.then(job, job);
    this.chain = run.catch(() => undefined);
    return run;
  }

  newGame(): Promise<void> {
    return this.queue(async () => {
      await this.ready;
      this.send('ucinewgame');
      await this.sync();
    });
  }

  /** Search one position. Resolves with candidate lines sorted best-first (one line unless multiPv > 1). */
  search(fen: string, opts: SearchOptions): Promise<SearchLine[]> {
    return this.queue(async () => {
      await this.ready;
      const multiPv = opts.multiPv ?? 1;
      // Data saver and 2 GB phones: one thread and a small hash table keep the engine light.
      const options = { MultiPV: multiPv, ...(saverOn() ? { Threads: 1, Hash: 16 } : {}), ...opts.options };
      for (const [k, v] of Object.entries(options)) this.send(`setoption name ${k} value ${v}`);
      await this.sync();
      const byPv = new Map<number, SearchLine>();
      const onInfo = (line: string) => {
        const info = parseInfo(line);
        if (info && info.pv.length) byPv.set(info.multipv, { uci: info.pv[0], score: info.score, depth: info.depth, pv: info.pv });
      };
      this.listeners.add(onInfo);
      this.send(`position fen ${fen}`);
      this.send(`go movetime ${Math.round(opts.movetime)}${opts.nodes ? ` nodes ${opts.nodes}` : ''}`);
      const best = await this.waitFor((l) => l.startsWith('bestmove'));
      this.listeners.delete(onInfo);
      const lines = [...byPv.entries()].sort((a, b) => a[0] - b[0]).map(([, v]) => v);
      const bestUci = best.split(' ')[1];
      if (!lines.length && bestUci && bestUci !== '(none)') return [{ uci: bestUci, score: { cp: 0 }, depth: 0, pv: [bestUci] }];
      return lines;
    });
  }

  /** Ask the running search to finish now (its result still resolves). */
  stop() {
    this.send('stop');
  }

  destroy() {
    this.dead = true;
    this.listeners.clear();
    this.worker.terminate();
  }
}

/** Convert a search line to White's point of view. */
export function whiteScore(line: SearchLine, turn: 'w' | 'b'): Score {
  return toWhite(line.score, turn);
}
