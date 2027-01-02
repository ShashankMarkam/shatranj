import { parseInfo, type Score } from './score';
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
  private pending = new Set<(error: Error) => void>();
  private failure: Error | null = null;
  readonly ready: Promise<void>;

  constructor() {
    this.worker = new Worker(`${import.meta.env.BASE_URL}engine/stockfish.js`);
    this.worker.onmessage = (e) => {
      const line = String(e.data);
      for (const l of [...this.listeners]) l(line);
    };
    this.worker.onerror = (e) => this.fail(new Error(e.message || 'engine worker failed'));
    this.worker.onmessageerror = () => this.fail(new Error('engine message failed'));
    this.ready = this.waitFor(l => l === 'uciok', 20_000).then(() => undefined);
    void this.ready.catch(()=>undefined); // consumers still receive the rejection
    this.send('uci');
  }

  private fail(error: Error) {
    if (this.dead) return;
    this.dead = true;
    this.failure = error;
    for (const reject of [...this.pending]) reject(error);
    this.listeners.clear();
    this.worker.terminate();
  }

  private send(cmd: string) {
    if (!this.dead) this.worker.postMessage(cmd);
  }

  private waitFor(match: (line: string) => boolean, maxMs = 15_000): Promise<string> {
    if (this.dead) return Promise.reject(this.failure ?? new Error('engine closed'));
    return new Promise((resolve,reject) => {
      const cleanup = () => { clearTimeout(timer); this.listeners.delete(fn); this.pending.delete(cancel); };
      const cancel = (e:Error) => { cleanup(); reject(e); };
      const fn = (line: string) => { if (match(line)) { cleanup(); resolve(line); } };
      const timer = setTimeout(() => this.fail(new Error('engine timed out')), maxMs);
      this.listeners.add(fn);
      this.pending.add(cancel);
    });
  }

  private async sync() {
    const ready = this.waitFor(l => l === 'readyok');
    this.send('isready');
    await ready;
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
      if (this.dead) throw this.failure ?? new Error('engine closed');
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
      const result = this.waitFor(l => l.startsWith('bestmove'), Math.max(15_000,opts.movetime+10_000));
      this.send(`go movetime ${Math.round(opts.movetime)}${opts.nodes ? ` nodes ${opts.nodes}` : ''}`);
      let best: string;
      try { best = await result; } finally { this.listeners.delete(onInfo); }
      // stopped in the middle of a round, the engine can give one move twice
      const lines = [...byPv.entries()].sort((a, b) => a[0] - b[0]).map(([, v]) => v).filter((l, i, all) => all.findIndex((x) => x.uci === l.uci) === i);
      const bestUci = best.split(' ')[1];
      if (!lines.length && bestUci && bestUci !== '(none)') throw new Error('engine returned no evaluated line');
      // the move the engine settled on comes first, whatever the last rounds reported
      return [...lines].sort((a, b) => Number(b.uci === bestUci) - Number(a.uci === bestUci));
    });
  }

  /** Ask the running search to finish now (its result still resolves). */
  stop() {
    this.send('stop');
  }

  destroy() {
    this.fail(new Error('engine closed'));
  }
}
