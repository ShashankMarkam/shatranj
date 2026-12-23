// The deep games of the library -> src/content/greats/games.json: moves, and Stockfish's score and best move at every position.
// Usage: node scripts/build-greats.mjs [--depth 16] [--jobs 4]. Scores already in the file for the same moves are kept.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { Chess } from 'chess.js';
import { startEngine } from './engine-node.mjs';
import { games, nameOf } from './build-library.mjs';
import { GREATS } from './content/greats.mjs';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? Number(process.argv[i + 1]) : d; };
const OUT = 'src/content/greats/games.json';
const RES = { w: '1-0', b: '0-1', d: '1/2-1/2' };
const old = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : {};
const out = {};
for (const [id, file, white, black, year, place, res, pick] of GREATS) {
  let sans, w = white, b = black;
  if (!file) sans = pick.split(' ');
  else {
    const hit = games(readFileSync(`D:/shatranj-shala-data/pgn/${file}.pgn`, 'latin1').replace(/\r/g, '')).filter(({ h, body }) => (
      h.White.startsWith(white) && h.Black.startsWith(black) && h.Result === RES[res] && (h.Date ?? '').startsWith(year === 1930 ? '19' : file.includes('Candidates1990') ? '199' : String(year))
      && (!pick || Number(body.match(/(\d+)\.(?!.*\d+\.)/)?.[1]) === pick)));
    const own = hit.at(-1);
    if (!own) { console.log('NOT FOUND', id); continue; }
    if (hit.length > 1) console.log(id, hit.length, 'found, last taken:', own.h.Event, own.h.Date, own.h.Round);
    const c = new Chess();
    c.loadPgn(own.body.replace(/(1-0|0-1|1\/2-1\/2|\*)\s*$/, '').trim());
    sans = c.history(); w = nameOf(own.h.White); b = nameOf(own.h.Black);
  }
  const last = new Chess();
  sans.forEach((s) => last.move(s));
  out[id] = { white: w, black: b, year, place, result: res, end: last.fen().split(' ')[0], moves: sans.join(' ') };
}
const todo = Object.entries(out).filter(([id, g]) => { const o = old[id]; if (o?.moves === g.moves && o.cp) { g.cp = o.cp; g.best = o.best; return false; } return true; });
console.log(Object.keys(out).length, 'games,', todo.length, 'to score');
await Promise.all(Array.from({ length: arg('--jobs', 4) }, async () => {
  const sf = startEngine();
  for (let next = todo.shift(); next; next = todo.shift()) {
    const [, g] = next;
    const c = new Chess();
    const cp = [], best = [];
    for (const san of [null, ...g.moves.split(' ')]) {
      if (san) c.move(san);
      if (c.isGameOver()) { cp.push(c.isCheckmate() ? (c.turn() === 'w' ? -10000 : 10000) : 0); best.push(''); continue; }
      const r = await sf.evaluate(c.fen(), arg('--depth', 16));
      const white = c.turn() === 'w' ? 1 : -1;
      // White's view; a mate in n is 10000 - n
      cp.push(r.mate !== undefined ? white * Math.sign(r.mate) * (10000 - Math.abs(r.mate)) : white * r.cp);
      best.push(r.best);
    }
    g.cp = cp; g.best = best.join(' ');
  }
  sf.quit();
}));
writeFileSync(OUT, '{\n' + Object.entries(out).map(([id, g]) => `${JSON.stringify(id)}:${JSON.stringify(g)}`).join(',\n') + '\n}\n');
console.log('written');
