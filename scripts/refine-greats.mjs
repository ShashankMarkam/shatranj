// Second, deeper look at the famous games: every position beside a big swing. Then a position is worth what the next one shows, as in the app's own review (settle in src/engine/grade.ts). Rewrites src/content/greats/games.json.
// Usage: node scripts/refine-greats.mjs [--ms 6000] [--jobs 6] [--swing 8]
import { readFileSync, writeFileSync } from 'node:fs';
import { Chess } from 'chess.js';
import { startEngine } from './engine-node.mjs';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? Number(process.argv[i + 1]) : d; };
const OUT = 'src/content/greats/games.json';
const all = JSON.parse(readFileSync(OUT, 'utf8'));
const win = (cp) => 100 / (1 + Math.exp(-0.00368208 * cp));
const jobs = [];
for (const [id, g] of Object.entries(all)) {
  const need = new Set();
  g.cp.forEach((v, i) => { if (i && Math.abs(win(v) - win(g.cp[i - 1])) >= arg('--swing', 8)) for (const k of [i - 1, i, i + 1]) if (g.cp[k] !== undefined && Math.abs(g.cp[k]) < 9900) need.add(k); });
  const c = new Chess(); const fens = [c.fen()];
  for (const san of g.moves.split(' ')) { c.move(san); fens.push(c.fen()); }
  const best = g.best.split(' ');
  g.best = best;
  for (const k of need) jobs.push({ id, k, fen: fens[k] });
}
console.log(jobs.length, 'positions');
let done = 0;
await Promise.all(Array.from({ length: arg('--jobs', 6) }, async () => {
  const sf = startEngine();
  for (let j = jobs.shift(); j; j = jobs.shift()) {
    const c = new Chess(j.fen);
    if (c.isGameOver()) continue;
    const r = await sf.evaluate(j.fen, `24 movetime ${arg('--ms', 6000)}`);
    const white = c.turn() === 'w' ? 1 : -1;
    all[j.id].cp[j.k] = r.mate !== undefined ? white * Math.sign(r.mate) * (10000 - Math.abs(r.mate)) : white * r.cp;
    all[j.id].best[j.k] = r.best;
    if (++done % 50 === 0) console.log(done);
  }
  sf.quit();
}));
for (const g of Object.values(all)) {
  const c = new Chess();
  const uci = g.moves.split(' ').map((san) => { const m = c.move(san); return m.from + m.to + (m.promotion ?? ''); });
  for (let i = uci.length - 1; i >= 0; i--) {
    const white = i % 2 === 0;
    // a mate is one move further off for the side that is about to play it
    const next = Math.abs(g.cp[i + 1]) > 9000 && (g.cp[i + 1] > 0) === white ? g.cp[i + 1] - Math.sign(g.cp[i + 1]) : g.cp[i + 1];
    if (g.best[i] === uci[i] || (white ? next > g.cp[i] : next < g.cp[i])) { g.cp[i] = next; g.best[i] = uci[i]; }
  }
  g.best = g.best.join(' ');
}
writeFileSync(OUT, '{\n' + Object.entries(all).map(([id, g]) => `${JSON.stringify(id)}:${JSON.stringify(g)}`).join(',\n') + '\n}\n');
console.log('written');
