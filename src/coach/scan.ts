import { Chess } from 'chess.js';
import { playUci } from '../chess/moves';
import { reasonFor } from '../chess/reason';
import { Engine } from '../engine/engine';
import { gradeMove, isError, phasesOf, settle, type Checked, type Colour } from '../engine/grade';
import { scoreToCp, toWhite, winPercent, type Score } from '../engine/score';
import { db, type NoteRow, type Scan, type Slip } from '../progress/db';
import { speedOf } from './mistakes';
import type { FinishedGame } from '../engine/lastGame';
import { instanceKey, noteKey, pastGames } from '../games/past';
import { outcomeOf } from '../games/store';
import type { ImportedGame } from '../games/importer';

const LOOK = { nodes: 45_000, movetime: 300, multiPv: 2, options: { UCI_LimitStrength: false, 'Skill Level': 20 } }; // lighter than a review: it reads many games
const MOST = 30;
const RUSHED_S = 3;
const WINNING = 88; // percent: about four pawns

/** What the engine's view of a game says about how you played it. `raw` has one entry for every position, from White's side.
 *  The review and the coach both come through here, so they name the same mistakes. */
export function readScan(moves: string[], you: Colour, raw: Checked[], times?: number[], start?: string): Pick<Scan, 'slips' | 'lostWin'> & { top: number } {
  const c = new Chess(start);
  const fens = [c.fen()];
  const turns: Colour[] = [];
  for (const u of moves) { const turn = c.turn(); if (!playUci(c, u)) break; turns.push(turn); fens.push(c.fen()); }
  const seen = settle(raw, moves, turns);
  const phases = phasesOf(fens);
  const slips: Slip[] = [];
  let top = 0;
  let prev: { uci: string; loss: number } | undefined;
  for (let i = 0; i < turns.length && i + 1 < seen.length; i++) {
    const { grade, loss } = gradeMove(fens[i], moves[i], seen[i], seen[i + 1].score, false, prev);
    prev = { uci: moves[i], loss };
    const white = winPercent(scoreToCp(seen[i + 1].score));
    top = Math.max(top, you === 'w' ? white : 100 - white);
    const line = seen[i].lines[0];
    if (turns[i] !== you || !isError(grade) || !line) continue;
    const forced = (seen[i].score.mate ?? 0) * (you === 'w' ? 1 : -1) > 0;
    const reply = seen[i + 1].lines[0]?.uci;
    const r = reasonFor(fens[i], moves[i], line.uci, reply, forced);
    slips.push({
      ply: i, key: r.key, phase: phases[i], fen: fens[i], played: moves[i], line: (line.pv.length ? line.pv : [line.uci]).slice(0, 5), score: seen[i].score, ...(reply && { reply }),
      ...(r.params.piece && { piece: r.params.piece }), ...(times?.[i] !== undefined && times[i] < RUSHED_S && { rushed: true }),
    });
  }
  return { slips, top };
}

export const scanOf = (g: { at: string; you: Colour; result: Scan['result'] }, found: ReturnType<typeof readScan>): Scan =>
  ({ v: 2, at: g.at, you: g.you, result: g.result, slips: found.slips, ...(found.top >= WINNING && g.result !== 'won' && { lostWin: true }) });

/** The game in your history that this finished one is, if it is one you played from the normal start. */
export const ownGame = <T extends { moves: string[]; id?:string|number; you?:Colour }>(game: FinishedGame, games: T[]): T | undefined => {
  if(game.start || game.botId==='import')return undefined;
  if(game.historyId!==undefined)return games.find(g=>g.id===game.historyId);
  return games.find(g=>(!g.you||g.you===game.you)&&noteKey(g.moves)===noteKey(game.moves));
};

/** Keeps a finished review. The coach learns from it only when the game is in your own history: not the sample,
 *  an imported game (already kept under its own id), or one set up from another position. */
export async function saveReview(game: FinishedGame, marks: Pick<NoteRow, 'w' | 'b'>, raw: Checked[]): Promise<void> {
  const key = noteKey(game.moves, game.start);
  const mine = ownGame(game, await pastGames());
  if (!mine) return db.transaction('rw', db.notes, async () => { await db.notes.put({ ...(await db.notes.get(key)), key, ...marks }); });
  const result = mine.result === '1/2-1/2' ? 'drew' : (mine.result === '1-0') === (mine.you === 'w') ? 'won' : 'lost';
  await db.transaction("rw",db.notes,async()=>{await db.notes.put({...(await db.notes.get(key)),key,...marks});});
  await saveScan(instanceKey(mine.id), scanOf({ at: mine.at, you: mine.you, result }, readScan(mine.moves, mine.you, raw, mine.times)), marks);
}

/** Keeps what was found about one game, beside its review, without forgetting which mistakes you have already fixed. */
export async function saveScan(key: string, scan: Scan, review?: Pick<NoteRow, 'w' | 'b'>): Promise<void> {
  await db.transaction('rw', db.notes, async () => {
    const old = await db.notes.get(key);
    // fixed means this move in this position, not whatever a newer reading finds at the same ply
    const sign = (s: Slip) => `${s.ply}|${s.fen}|${s.played}`;
    const fixed = new Set(old?.scan?.slips.filter((s) => s.fixed).map(sign));
    await db.notes.put({ ...old, ...review, key, scan: { ...scan, at: old?.scan?.at ?? scan.at, slips: scan.slips.map((s) => (fixed.has(sign(s)) ? { ...s, fixed: true } : s)) } });
  });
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
      if (!lines.length) throw new Error('engine gave nothing'); // never grade a position as level by default
      out.push({ score: lines[0].score, lines });
    }
    if (i < moves.length && !playUci(c, moves[i])) throw new Error(`illegal move at ply ${i}`);
  }
  return out;
}

export interface Reading { done: number; of: number }
type Job = { key: string; at: string; moves: string[]; you: Colour; result: Scan['result']; times?: number[]; extra?: Pick<Scan, 'from' | 'opp' | 'speed'> };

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
        try {
          const seen = await check(engine, g.moves, () => stopped);
          if (!seen) return;
          await saveScan(g.key, { ...scanOf(g, readScan(g.moves, g.you, seen, g.times)), ...g.extra });
        } catch { /* a game that cannot be read is tried again next visit; the others carry on */ }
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
  const known = new Set(notes.filter((n) => n.scan?.v === 2).map((n) => n.key));
  return games.filter((g) => g.moves.length >= 4 && !known.has(instanceKey(g.id))).slice(0, MOST)
    .map((g) => ({ key: instanceKey(g.id), at: g.at, moves: g.moves, you: g.you, result: outcomeOf(g), times: g.times }));
}, onStep);

/** Games from Chess.com, Lichess or a file: read once, and only what was found is kept. */
export const readImported = (games: ImportedGame[], from: NonNullable<Scan['from']>, onStep: (r: Reading | null) => void): (() => void) => read(async () => {
  const known = new Set((await db.notes.toArray()).filter((n) => n.scan?.v === 2).map((n) => n.key));
  const todo: ImportedGame[] = []; // the latest MOST: a whole history would take days, and replaying it all would freeze the screen
  for (const g of games) {
    if (todo.length === MOST) break;
    if (g.you && g.result !== '*' && !known.has(`x:${from}:${g.id}:${g.you}`) && g.moves.length >= 4) todo.push(g);
  }
  return todo.map((g) => ({ key: `x:${from}:${g.id}:${g.you}`, at: g.date || '2000-01-01', moves: g.moves, you: g.you!, result: g.result === '1/2-1/2' ? 'drew' : (g.result === '1-0') === (g.you === 'w') ? 'won' : 'lost',
      extra: { from, opp: g.you === 'w' ? g.black : g.white, speed: speedOf(g.tc) } }));
}, onStep);

export const loadScans = async (): Promise<Scan[]> => {
  const notes=await db.notes.toArray();
  const modern=notes.filter(n=>n.scan&&(n.key.startsWith('local:')||n.key.startsWith('online:')||/^x:[^:]+:.*:[wb]$/.test(n.key)));
  const used=new Set(modern.map(n=>n.scan!.at+'|'+n.scan!.you));
  return [...modern,...notes.filter(n=>n.scan&&!modern.includes(n)&&!used.has(n.scan.at+'|'+n.scan.you))].map(n=>n.scan!);
};
