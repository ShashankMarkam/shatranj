import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Chess } from 'chess.js';
import { Board, type Arrow } from '../chess/Board';
import { parseUci, playUci, sanOf } from '../chess/moves';
import { Engine } from '../engine/engine';
import { scoreToCp } from '../engine/score';
import { Ctl } from '../screens/gameParts';
import { Ico } from '../ui/Ico';
import { HintBtn, SheruSays } from '../ui/bits';
import { TopBack } from '../ui/TopBack';
import { useFitBoard } from '../ui/useFitBoard';
import { LookFirstButton } from '../ui/LookFirstButton';
import type { Goal } from './drills';
import { keepers, known, type Known } from './exact';
import { HOLD_MOVES, KEEP_MOVES, judge, type Ended, type Verdict } from './judge';

const FULL = { UCI_LimitStrength: false, 'Skill Level': 20 } as const;
const THINK_MS = 500;

export interface Task { fen: string; you: 'w' | 'b'; goal: Goal; title: string; /** The one thing to know here. */ idea: string; /** What to say after a win, if not the idea again. */ won?: string }

function endedOf(c: Chess, you: 'w' | 'b'): Ended {
  if (c.isCheckmate()) return c.turn() === you ? 'mateAgainst' : 'mateByYou';
  return c.isDraw() ? 'draw' : null;
}
const bareOf = (c: Chess, you: 'w' | 'b') => c.board().flat().filter((p) => p && p.color !== you).length === 1;

type Done = { v: NonNullable<Verdict>; /** After a slip: how many moves were good enough. */ good?: number };

/** One position played out: your side against Stockfish at full strength. With seven men or fewer every move is judged exactly. */
export function PlayOut({ task, back, onWon, next, extra }: { task: Task; back: string; onWon: () => void; /** The main button once it is won. */ next: ReactNode; extra?: ReactNode }) {
  const { t } = useTranslation();
  const { you, goal } = task;
  const chess = useRef(new Chess(task.fen));
  const root = useRef<HTMLDivElement>(null);
  useFitBoard(root);
  const engine = useRef<Engine | null>(null);
  const [fen, setFen] = useState(task.fen);
  const [last, setLast] = useState<{ from: string; to: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Done | null>(null);
  const [moves, setMoves] = useState(0);
  const [hint, setHint] = useState(0); // 1 the idea, 2 how many moves are good enough, 3 the move
  const [best, setBest] = useState(''); // the move the last hint shows
  const [failed, setFailed] = useState(false);
  const [truth, setTruth] = useState<{ fen: string; k: Known } | null>(null);
  const [fastest, setFastest] = useState<number>(); // moves to mate from the start, with best play
  const alive = useRef(true);

  const mine = !busy && !result && !failed && fen.split(' ')[1] === you;
  // ask for the exact answer while you think, so the verdict on your move is there at once
  useEffect(() => {
    if (!mine) return;
    let live = true;
    void known(fen).then((k) => {
      if (!live || !k) return;
      setTruth({ fen, k });
      if (fen === task.fen && goal === 'mate') setFastest(k.mateIn);
    });
    return () => { live = false; };
  }, [fen, mine, task.fen, goal]);
  const now = truth?.fen === fen ? truth.k : null;

  const finish = (v: NonNullable<Verdict>, good?: number) => {
    setResult({ v, good });
    setBusy(false);
    if (v.done === 'won') onWon();
  };
  const show = (m?: { from: string; to: string }) => { setFen(chess.current.fen()); setLast(m ? { from: m.from, to: m.to } : null); };

  /** Judges the move you just made, then plays the engine's answer. `before` is the position you moved in, null when the engine starts. */
  async function reply(n: number, before: string | null, uci: string, promoted: boolean) {
    setBusy(true);
    try {
      const e = engine.current!;
      if (before) {
        const k = await known(before);
        if (!alive.current) return;
        const good = k && keepers(k, goal);
        const step = { goal, ended: null, promoted, bare: bareOf(chess.current, you), kept: good && good.some((m) => m.uci === uci), youMoves: n };
        const sure = judge({ ...step, youCp: null });
        if (sure) return finish(sure, good?.length);
        const [top] = await e.search(chess.current.fen(), { movetime: THINK_MS, options: FULL });
        if (!alive.current || !top) return;
        const v = judge({ ...step, youCp: -scoreToCp(top.score) });
        if (v) return finish(v, good?.length);
        show(playUci(chess.current, top.uci) ?? undefined);
      } else {
        const [top] = await e.search(chess.current.fen(), { movetime: THINK_MS, options: FULL });
        if (!alive.current || !top) return;
        show(playUci(chess.current, top.uci) ?? undefined);
      }
      const after = judge({ goal, ended: endedOf(chess.current, you), promoted: false, bare: false, kept: null, youCp: null, youMoves: n });
      if (after) return finish(after);
      setBusy(false);
    } catch {
      if (alive.current) setFailed(true);
    }
  }

  useEffect(() => {
    alive.current = true;
    const e = new Engine();
    engine.current = e;
    // the engine plays first when it is not your side's move
    const id = window.setTimeout(() => { if (chess.current.turn() !== you) void reply(0, null, '', false); }, 0);
    return () => { alive.current = false; window.clearTimeout(id); engine.current = null; e.destroy(); };
    // reply reads refs and setters only; the task never changes inside one mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const quiet = () => { setHint(0); setBest(''); };
  function onMove(uci: string) {
    const before = chess.current.fen();
    const m = playUci(chess.current, uci);
    if (!m) return;
    quiet();
    show(m);
    const n = moves + 1;
    setMoves(n);
    const promoted = !!m.promotion;
    const ended = endedOf(chess.current, you);
    if (!ended) return void reply(n, before, uci, promoted);
    // the game is over on the board, whatever anyone thinks of the move
    finish(judge({ goal, ended, promoted, bare: false, kept: null, youCp: null, youMoves: n })!);
  }

  /** Back to your last turn, before or after the drill has ended. */
  function undo() {
    if (!chess.current.undo()) return;
    if (chess.current.turn() !== you) chess.current.undo();
    show(chess.current.history({ verbose: true }).at(-1));
    quiet(); setResult(null); setMoves((n) => n - 1);
  }
  function restart() {
    chess.current = new Chess(task.fen);
    show(); quiet(); setResult(null); setMoves(0); setFailed(false);
    if (chess.current.turn() !== you) void reply(0, null, '', false);
  }

  const good = now && keepers(now, goal);
  async function askHint() {
    let step = hint + 1;
    if (step === 2 && !good?.length) step = 3; // nothing exact to say
    setHint(step);
    if (step < 3) return;
    let uci = good?.[0]?.uci;
    if (!uci) {
      setBusy(true);
      try { uci = (await engine.current!.search(fen, { movetime: 400, options: FULL }))[0]?.uci; } catch { setFailed(true); }
      if (!alive.current) return;
      setBusy(false);
    }
    if (uci) setBest(uci);
  }

  const arrow: Arrow[] = best ? [{ ...parseUci(best), tone: 'right' }] : [];
  const v = result?.v;
  const side = goal === 'draw' ? 'draw' : 'win';
  const total = goal === 'draw' ? HOLD_MOVES : goal === 'keep' ? KEEP_MOVES : 0;
  const quick = v?.done === 'won' && goal === 'mate' && fastest ? t('eg.fastest', { n: fastest, m: moves }) : '';
  const title = v?.done === 'won' ? t('endgame.won') : v ? t(v.why === 'slipped' ? `endgame.lost.slipped.${side}` : `endgame.lost.${v.why}`) : '';

  return (
    <div ref={root} className="fit-screen split" style={{ ['--chrome' as string]: '230px' }}>
      <TopBack to={back} title={task.title}><span className="num small muted">{total ? `${Math.min(moves, total)}/${total}` : t('eg.move', { n: moves + (result ? 0 : 1) })}</span></TopBack>
      <Board
        fen={fen}
        orientation={you === 'w' ? 'white' : 'black'}
        interactive={mine}
        onMove={onMove}
        highlights={last ? { [last.from]: ['last'], [last.to]: ['last'] } : {}}
        arrows={arrow}
      />
      <div className="lesson-foot">
        {!v && (
          <>
            <SheruSays live>
              <p>{failed ? t('endgame.loadError') : best ? <strong>{t('eg.best', { san: sanOf(fen, best) })}</strong> : hint === 1 ? task.idea : hint === 2 && good ? <strong>{t(`eg.good.${side}`, { count: good.length, of: now.moves.length })}</strong> : <strong>{t(`endgames.goal.${goal}`, { n: total })}</strong>}</p>
            </SheruSays>
            <div className="btn-row px-tools">
              <HintBtn label={hint ? t('hint.more') : undefined} disabled={!mine || hint >= 3} onClick={() => void askHint()} />
              <Ctl icon="undo" label={t('eg.undo')} disabled={!mine || moves === 0} onClick={undo} />
              <LookFirstButton fen={fen} disabled={!mine} className="ctl" />
              <Ctl icon="redo" label={t('eg.again')} disabled={busy || moves === 0} onClick={restart} />
            </div>
          </>
        )}
        {v && (
          <>
            <div className={`explain-panel ${v.done === 'won' ? 'solved' : 'revealed'}`}>
              <p className={`feedback fb-${v.done === 'won' ? 'right' : 'answer'}`} role="status">{title}</p>
              <p>{v.done === 'won' ? quick || (task.won ?? task.idea) : v.why !== 'slipped' ? task.idea : result.good ? t(`eg.kept.${side}`, { count: result.good }) : t('eg.look')}</p>
            </div>
            {v.done === 'won' && extra}
            <div className="btn-with">
              {v.done === 'won' ? next : <button type="button" className="btn btn-ico" onClick={undo}><Ico name="undo" /><span>{t('eg.undoTry')}</span></button>}
              <Ctl icon="redo" label={t('eg.again')} onClick={restart} />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
