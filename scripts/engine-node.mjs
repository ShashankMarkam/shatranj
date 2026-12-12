// Runs the unmodified Stockfish files from public/engine/ under Node, for checking data (never shipped).
// Node reads stockfish.js as a module here, so the files are copied to a temp folder with a .cjs name; the originals are not touched.
import { copyFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const engineDir = fileURLToPath(new URL('../public/engine/', import.meta.url));

export function startEngine() {
  const dir = mkdtempSync(join(tmpdir(), 'shatranj-sf-'));
  copyFileSync(join(engineDir, 'stockfish.js'), join(dir, 'stockfish.cjs'));
  copyFileSync(join(engineDir, 'stockfish.wasm'), join(dir, 'stockfish.wasm'));
  const child = spawn(process.execPath, [join(dir, 'stockfish.cjs')], { stdio: ['pipe', 'pipe', 'ignore'] });
  let buf = '';
  const waiters = [];
  child.stdout.on('data', (d) => {
    buf += d;
    let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i).trim();
      buf = buf.slice(i + 1);
      for (const w of [...waiters]) if (w.match(line)) { waiters.splice(waiters.indexOf(w), 1); w.resolve(line); }
    }
  });
  const send = (s) => child.stdin.write(s + '\n');
  const waitFor = (match) => new Promise((resolve) => waiters.push({ match, resolve }));
  const ready = (async () => { send('uci'); await waitFor((l) => l === 'uciok'); send('isready'); await waitFor((l) => l === 'readyok'); })();
  return {
    /** Score for the side to move at the given depth: { cp } or { mate } (plies to mate, negative when being mated), plus best move. */
    async evaluate(fen, depth = 16) {
      await ready;
      send('ucinewgame'); send('setoption name UCI_LimitStrength value false'); send(`position fen ${fen}`);
      let last = null;
      const onInfo = { match: (l) => { if (l.startsWith('info') && l.includes(' score ')) last = l; return false; }, resolve() {} };
      waiters.push(onInfo);
      send(`go depth ${depth}`);
      const best = await waitFor((l) => l.startsWith('bestmove'));
      waiters.splice(waiters.indexOf(onInfo), 1);
      const m = last && last.match(/score (cp|mate) (-?\d+)/);
      return { [m?.[1] ?? 'cp']: Number(m?.[2] ?? 0), best: best.split(' ')[1] };
    },
    quit() { send('quit'); child.kill(); },
  };
}
