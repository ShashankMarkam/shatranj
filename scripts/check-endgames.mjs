// Checks every endgame drill, or the ids given: legal, worth what its goal says (tablebase; Stockfish above seven men), and playable to a
// "won" with the app's own rules when you play the best moves against Stockfish. Also counts how often the rules would wrongly stop you
// without the tablebase, when only the engine can judge. Usage: node scripts/check-endgames.mjs [id,id,...]   (about 5 seconds a drill)
import { Chess } from 'chess.js';
import { DRILLS } from '../src/endgames/drills.ts';
import { judge } from '../src/endgames/judge.ts';
import { keepers, known, menOf } from '../src/endgames/exact.ts';
import { startEngine } from './engine-node.mjs';

const only = process.argv[2]?.split(',');
const engine = startEngine();
const go = (c, move) => c.move(typeof move === 'string' ? { from: move.slice(0, 2), to: move.slice(2, 4), promotion: move[4] } : move);
const endedOf = (c, you) => (c.isCheckmate() ? (c.turn() === you ? 'mateAgainst' : 'mateByYou') : c.isDraw() ? 'draw' : null);
const bareOf = (c, you) => c.board().flat().filter((p) => p && p.color !== you).length === 1;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** One question at a time, and a full minute's rest when the service has had enough: its rules for scripts. */
const ask = async (fen) => { await sleep(150); return (await known(fen)) ?? (menOf(fen) > 7 ? null : sleep(61_000).then(() => known(fen))); };
let bad = 0;
for (const d of DRILLS.filter((x) => !only || only.includes(x.id))) {
  const c = new Chess(d.fen); // throws if the position is not legal
  const said = [];
  let moves = 0, wrongly = 0, verdict = null, first = '';
  if (c.turn() !== d.you) go(c, (await engine.lines(c.fen(), 1, 'movetime 100'))[0].uci);
  while (!verdict && moves < 70) {
    const k = await ask(c.fen());
    if (!k && menOf(c.fen()) <= 7) { said.push('no answer from the tablebase'); break; }
    const good = k ? keepers(k, d.goal) : [{ uci: (await engine.lines(c.fen(), 1, 'movetime 700'))[0].uci }];
    if (!good.length) { said.push(`cannot be ${d.goal === 'draw' ? 'held' : 'won'} at move ${moves + 1}`); break; }
    if (!moves) first = k ? `${good.length}/${k.moves.length} moves keep it` : 'engine only';
    const m = go(c, good[0].uci);
    moves++;
    const now = { goal: d.goal, ended: endedOf(c, d.you), promoted: !!m.promotion, bare: bareOf(c, d.you), kept: k ? true : null, youCp: null, youMoves: moves };
    verdict = judge(now);
    if (verdict) break;
    const [reply] = await engine.lines(c.fen(), 1, 'movetime 100');
    verdict = judge({ ...now, youCp: -reply.cp });
    if (judge({ ...now, kept: null, youCp: -reply.cp })?.done === 'lost') wrongly++;
    if (verdict) break;
    go(c, reply.uci);
    verdict = judge({ ...now, ended: endedOf(c, d.you), promoted: false, bare: false });
  }
  if (verdict?.done !== 'won') said.push(`best play ends ${JSON.stringify(verdict)} after ${moves}`);
  if (said.length) bad++;
  console.log(`${said.length ? 'BAD' : 'ok '} ${d.id.padEnd(15)} ${d.goal.padEnd(8)} ${String(moves).padStart(2)} moves  ${first.padEnd(24)}${wrongly ? ` engine alone would stop it ${wrongly}x` : ''} ${said.join('; ')}`);
}
engine.quit();
if (bad) { console.error(`${bad} drill(s) failed`); process.exit(1); }
console.log('endgames: OK');
