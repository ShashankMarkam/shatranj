import { useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import { playUci } from '../chess/moves';
import { Engine, type SearchLine } from './engine';
import { formatScore, scoreToCp, toWhite, type Score } from './score';

export const FULL = { UCI_LimitStrength: false, 'Skill Level': 20 } as const;
export interface LineRow { uci: string; score: string; ahead: boolean; san: string[]; /** The same line as squares, and its score in centipawns. */ line: string[]; cp: number }

/** Stockfish's best lines for one position while `on`, the score from White's side, and the engine itself for other questions.
 *  `longer`: after the first answer it looks on for this many milliseconds and improves it. */
export function useLines(fen: string, on: boolean, multiPv: number, movetime = 700, longer = 0) {
  const engine = useRef<Engine | null>(null);
  /** How often a running search was cut short, so that another user of the engine can ask again. */
  const stops = useRef(0);
  const [found, setFound] = useState<{ fen: string; lines: SearchLine[] } | null>(null);
  const [failed, setFailed] = useState(false);
  const board = useMemo(() => new Chess(fen), [fen]);
  const over = board.isGameOver();
  const turn = board.turn();

  useEffect(() => () => { engine.current?.destroy(); engine.current = null; }, []);
  /** Started the first time it is needed. */
  const get = () => {
    if (!engine.current) {
      const e = new Engine();
      engine.current = e;
      e.ready.catch(() => engine.current === e && setFailed(true));
    }
    return engine.current;
  };
  useEffect(() => {
    if (!on || over) return;
    let stale = false;
    // someone stepping quickly through a game asks about the move they stop at, not every one on the way
    const id = setTimeout(() => {
      const e = get();
      stops.current++;
      e.stop();
      const ask = (ms: number) => e.search(fen, { movetime: ms, multiPv, options: FULL }).then((lines) => { if (!stale) setFound({ fen, lines }); });
      ask(movetime).then(() => { if (!stale && longer) return ask(longer); }).catch(() => { if (!stale) { setFailed(true); e.destroy(); if(engine.current===e) engine.current=null; } });
    }, 120);
    return () => { stale = true; clearTimeout(id); engine.current?.stop(); };
  }, [fen, on, over, multiPv, movetime, longer]);

  const lines = useMemo(() => (on && found?.fen === fen ? found.lines : []), [on, found, fen]);
  const rows = useMemo<LineRow[]>(() => lines.map((l) => {
    const c = new Chess(fen);
    const san: string[] = [];
    for (const u of l.pv.slice(0, 6)) { const m = playUci(c, u); if (!m) break; san.push(m.san); }
    const white = toWhite(l.score, turn);
    return { uci: l.uci, score: formatScore(white), ahead: scoreToCp(white) >= 0, san, line: l.pv.slice(0, 5), cp: scoreToCp(white) };
  }), [lines, fen, turn]);
  const ends: Score | null = board.isCheckmate() ? { cp: turn === 'w' ? -10000 : 10000 } : over ? { cp: 0 } : null;
  return { rows, score: ends ?? (lines[0] ? toWhite(lines[0].score, turn) : null), over, mate: board.isCheckmate(), failed, get, stops, depth: lines[0]?.depth ?? 0 };
}
