import { Chess } from 'chess.js';
import { playUci } from '../chess/moves';
import { reasonFor } from '../chess/reason';
import { Engine } from '../engine/engine';
import { gradeMove, isError, phasesOf, type Checked, type Colour } from '../engine/grade';
import { scoreToCp, toWhite, winPercent, type Score } from '../engine/score';
import { db, type Scan, type Slip } from '../progress/db';
import { noteKey, pastGames } from '../games/past';
import { outcomeOf } from '../games/store';
import type { ImportedGame } from '../games/importer';

const LOOK = { nodes: 45_000, movetime: 300, multiPv: 2, options: { UCI_LimitStrength: false, 'Skill Level': 20 } }; // lighter than a review: it reads many games
const MOST = 30;
const RUSHED_S = 3;
const WINNING = 88; // percent: about four pawns

/** What the engine's view of a game says about how you played it. `seen` has one entry for every position, from White's side. */
export function readScan(moves: string[], you: Colour, seen: Checked[], times?: number[]): Pick<Scan, 'slips' | 'lostWin'> & { top: number } {
  const c = new Chess();
  const fens = [c.fen()];
  for (const u of moves) { if (!playUci(c, u)) break; fens.push(c.fen()); }
  const phases = phasesOf(fens);
  const slips: Slip[] = [];
  let top = 0;
  let prev: { uci: string; loss: number } | undefined;
  for (let i = 0; i + 1 < Math.min(seen.length, fens.length); i++) {
    const { grade, loss } = gradeMove(fens[i], moves[i], seen[i], seen[i + 1].score, false, prev);
    prev = { uci: moves[i], loss };
    const mine = (i % 2 === 0) === (you === 'w');
    const white = winPercent(scoreToCp(seen[i + 1].score));
    top = Math.max(top, you === 'w' ? white : 100 - white);
    if (!mine || !isError(grade)) continue;
    const best = seen[i].lines[0]?.uci;
    slips.push({ ply: i, key: best ? reasonFor(fens[i], moves[i], best).key : 'generic', phase: phases[i], ...(times?.[i] !== undefined && times[i] < RUSHED_S && { rushed: true }) });
  }
  return { slips, top };
}

async function check(e: Engine, moves: string[], stop: () => boolean): Promise<Checked[] | null> {
  await e.newGame();
  const c = new Chess();
  const out: Checked[] = [];
  for (let i = 0; i <= moves.length; i++) {
    if (stop()) return null;
    if (c.isGameOver()) out.push({ score: c.isCheckmate() ? { cp: c.turn() === 'w' ? -10000 : 10000 } : { cp: 0 }, lines: [] });
    else {
      const turn = c.turn();
      const lines = (await e.search(c.fen(), LOOK)).map((l) => ({ uci: l.uci, pv: l.pv, score: toWhite(l.score, turn) as Score }));
      out.push({ score: lines[0]?.score ?? { cp: 0 }, lines });
    }
    if (i < moves.length && !playUci(c, moves[i])) break;
  }
  return out;
}

export interface Reading { done: number; of: number }
type Job = { key: string; at: string; moves: string[]; you: Colour; result: Scan['result']; times?: number[] };

/** Reads games one after another and keeps what it finds. `onStep` hears how far it is; calling the returned function stops it, and the next visit carries on. */
function read(jobs: () => Promise<Job[]>, onStep: (r: Reading | null) => void): () => void {
  let stopped = false;
  let engine: Engine | null = null;
  void (async () => {
    try {
      const todo = await jobs();
      if (!todo.length || stopped) return;
      engine = new Engine();
      await engine.ready;
      for (let i = 0; i < todo.length; i++) {
        onStep({ done: i, of: todo.length });
        const g = todo[i];
        const seen = await check(engine, g.moves, () => stopped);
        if (!seen) return;
        const { slips, top } = readScan(g.moves, g.you, seen, g.times);
        const scan: Scan = { at: g.at, you: g.you, result: g.result, slips, ...(top >= WINNING && g.result !== 'won' && { lostWin: true }) };
        const old = await db.notes.get(g.key);
        await db.notes.put({ ...old, key: g.key, scan });
      }
    } catch { /* no engine on this device: the coach works from puzzles and lessons alone */ } finally {
      engine?.destroy();
      if (!stopped) onStep(null);
    }
  })();
  return () => { stopped = true; engine?.destroy(); };
}

/** Your own latest games that have not been read yet. */
export const readMyGames = (onStep: (r: Reading | null) => void): (() => void) => read(async () => {
  const [games, notes] = await Promise.all([pastGames(), db.notes.toArray()]);
  const known = new Set(notes.filter((n) => n.scan).map((n) => n.key));
  return games.slice(0, MOST).filter((g) => g.moves.length >= 16 && !known.has(noteKey(g.moves)))
    .map((g) => ({ key: noteKey(g.moves), at: g.at, moves: g.moves, you: g.you, result: outcomeOf(g), times: g.times }));
}, onStep);

/** Games from Chess.com, Lichess or a file: read once, and only what was found is kept. */
export const readImported = (games: ImportedGame[], onStep: (r: Reading | null) => void): (() => void) => read(async () => {
  const known = new Set((await db.notes.toArray()).filter((n) => n.scan).map((n) => n.key));
  return games.filter((g) => g.you && g.result !== '*' && g.moves.length >= 16 && !known.has(`x:${g.id}`))
    .map((g) => ({ key: `x:${g.id}`, at: g.date || '2000-01-01', moves: g.moves, you: g.you!, result: g.result === '1/2-1/2' ? 'drew' : (g.result === '1-0') === (g.you === 'w') ? 'won' : 'lost' }));
}, onStep);

export const loadScans = async (): Promise<Scan[]> => (await db.notes.toArray()).flatMap((n) => (n.scan ? [n.scan] : []));
