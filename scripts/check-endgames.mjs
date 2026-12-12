// Checks every endgame drill against Stockfish: legal position, win drills winning for your side, draw drills level.
// Usage: node scripts/check-endgames.mjs   (a few seconds per drill)
import { Chess } from 'chess.js';
import { DRILLS } from '../src/endgames/drills.ts';
import { startEngine } from './engine-node.mjs';

const engine = startEngine();
let bad = 0;
for (const d of DRILLS) {
  new Chess(d.fen); // throws if the position is not legal
  const turn = d.fen.split(' ')[1];
  const r = await engine.evaluate(d.fen, 20);
  // score is for the side to move; turn it into your side's view
  const mine = (turn === d.you ? 1 : -1) * (r.mate !== undefined ? Math.sign(r.mate) * 10000 : r.cp);
  const ok = d.goal === 'draw' ? Math.abs(mine) <= 60 : mine >= 300;
  if (!ok) bad++;
  console.log(`${ok ? 'ok ' : 'BAD'} ${d.id.padEnd(11)} ${d.goal.padEnd(8)} your side ${mine > 0 ? '+' : ''}${mine}`);
}
engine.quit();
if (bad) { console.error(`${bad} drill(s) failed`); process.exit(1); }
console.log(`endgames: ${DRILLS.length} drills OK`);
