// What else could have been played: Stockfish's three best moves before every move of the famous games, each with how the line goes on.
// Writes src/content/greats/choices.json: game -> one entry per move played -> up to three "uci,uci,…|White's score". Can be stopped and run again.
// Usage: node scripts/build-choices.mjs [--ms 1500] [--deep 12000] [--jobs 8]
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { Chess } from 'chess.js';
import { startEngine } from './engine-node.mjs';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? Number(process.argv[i + 1]) : d; };
const OUT = 'src/content/greats/choices.json';
const PLIES = 5;
const games = JSON.parse(readFileSync('src/content/greats/games.json', 'utf8'));
const all = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : {};
const save = () => writeFileSync(OUT, '{\n' + Object.keys(games).map((id) => `${JSON.stringify(id)}:${JSON.stringify(all[id])}`).join(',\n') + '\n}\n');
const win = (cp) => 100 / (1 + Math.exp(-0.00368208 * cp));
async function search(wanted, ms) {
  const jobs = [];
  for (const [id, g] of Object.entries(games)) {
    const c = new Chess();
    const sans = g.moves.split(' ');
    all[id] ??= sans.map(() => null);
    sans.forEach((san, k) => { if (wanted(id, k)) jobs.push({ id, k, fen: c.fen(), white: k % 2 === 0 }); c.move(san); });
  }
  console.log(jobs.length, 'positions');
  let done = 0;
  if (jobs.length) await Promise.all(Array.from({ length: arg('--jobs', 8) }, async () => {
    const sf = startEngine();
    for (let j = jobs.shift(); j; j = jobs.shift()) {
      const lines = await sf.lines(j.fen, 3, `movetime ${ms}`);
      all[j.id][j.k] = lines.map((l) => `${l.pv.slice(0, PLIES).join(',')}|${j.white ? l.cp : -l.cp}`);
      if (++done % 100 === 0) { save(); console.log(done); }
    }
    sf.quit();
  }));
}
await search((id, k) => !all[id][k], arg('--ms', 1500));
// where the short search was far from what the game showed, a longer look
await search((id, k) => {
  const rows = all[id][k].map((x) => x.split(/[,|]/));
  const top = rows.find((r) => r[0] === games[id].best.split(' ')[k]) ?? rows[0];
  return Math.abs(win(Number(top.at(-1))) - win(games[id].cp[k])) >= 8;
}, arg('--deep', 12000));

// The game's own scores know how the game went on, so they decide: the best move leads with its score, and the played move has the score of what followed.
// A short search does not know that, so another move is placed by how far it fell behind the best one in the same search. Nothing beats the best.
const cpOf = (w) => Math.round(-Math.log(100 / Math.min(99.9, Math.max(0.1, w)) - 1) / 0.00368208);
for (const [id, g] of Object.entries(games)) {
  const c = new Chess();
  const best = g.best.split(' ');
  g.moves.split(' ').forEach((san, k) => {
    const s = k % 2 === 0 ? 1 : -1;
    const m = c.move(san);
    const uci = m.from + m.to + (m.promotion ?? '');
    const top = s * g.cp[k];
    const rows = all[id][k].map((x) => { const [line, cp] = x.split('|'); return { line, uci: line.split(',')[0], cp: s * Number(cp) }; });
    const seen = rows.find((r) => r.uci === best[k])?.cp ?? Math.max(...rows.map((r) => r.cp));
    if (!rows.some((r) => r.uci === best[k])) rows.push({ line: best[k], uci: best[k], cp: top });
    for (const r of rows) {
      if (r.uci === best[k]) { r.cp = top; continue; }
      if (r.uci === uci) { r.cp = Math.min(top, s * g.cp[k + 1]); continue; }
      const ahead = win(r.cp) - win(seen);
      if (ahead >= 5) console.log('beats the best', id, `${(k >> 1) + 1}${k % 2 ? 'b' : 'w'}`, 'played', uci, r.uci, r.cp, 'best', best[k], seen, 'settled', top);
      if (Math.abs(top - seen) > 30 && Math.abs(r.cp) < 9000) r.cp = cpOf(win(top) + ahead);
      r.cp = Math.min(r.cp, top);
    }
    rows.sort((a, b) => (b.uci === best[k]) - (a.uci === best[k]) || b.cp - a.cp);
    all[id][k] = rows.slice(0, 3).map((r) => `${r.line}|${s * r.cp}`);
  });
}
save();
console.log('written');
