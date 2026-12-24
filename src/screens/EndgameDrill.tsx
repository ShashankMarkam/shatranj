import { Icon } from '../app/Icon';
import { Ctl } from './gameParts';
import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Chess } from 'chess.js';
import { Board } from '../chess/Board';
import { parseUci, playUci } from '../chess/moves';
import type { Arrow } from '../chess/Board';
import { Engine } from '../engine/engine';
import { scoreToCp } from '../engine/score';
import { DRILLS, type Drill } from '../endgames/drills';
import { HOLD_MOVES, judge, type Ended, type Verdict } from '../endgames/judge';
import { markDone } from '../endgames/done';
import { finishStep } from '../coach/steps';
import { CoachNext } from '../coach/CoachNext';
import { Ico } from '../ui/Ico';
import { HintBtn, SheruSays } from '../ui/bits';
import { useFitBoard } from '../ui/useFitBoard';
import { LookFirstButton } from '../ui/LookFirstButton';

const FULL = { UCI_LimitStrength: false, 'Skill Level': 20 } as const;
const THINK_MS = 500;

function endedOf(c: Chess, you: 'w' | 'b'): Ended {
  if (c.isCheckmate()) return (c.turn() === 'w' ? 'b' : 'w') === you ? 'mateByYou' : 'mateAgainst';
  return c.isDraw() ? 'draw' : null;
}

/** One endgame drill: you play your side, Stockfish plays the other at full strength. */
export default function EndgameDrill() {
  const { id } = useParams();
  const drill = DRILLS.find((d) => d.id === id);
  const [run, setRun] = useState(0);
  if (!drill) return <Navigate to="/train/endgames" replace />;
  return <Drill key={`${drill.id}-${run}`} drill={drill} onRetry={() => setRun((r) => r + 1)} />;
}

function Drill({ drill, onRetry }: { drill: Drill; onRetry: () => void }) {
  const { t } = useTranslation();
  const chess = useRef(new Chess(drill.fen));
  const root = useRef<HTMLDivElement>(null);
  useFitBoard(root);
  const engine = useRef<Engine | null>(null);
  const [fen, setFen] = useState(drill.fen);
  const [last, setLast] = useState<{ from: string; to: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Verdict>(null);
  const [moves, setMoves] = useState(0);
  const [hint, setHint] = useState<Arrow[]>([]);
  const [failed, setFailed] = useState(false);
  const [idea, setIdea] = useState(false);
  const alive = useRef(true);

  const finish = (v: NonNullable<Verdict>) => {
    setResult(v);
    setBusy(false);
    if (v.done === 'won') { markDone(drill.id); void finishStep('drill'); }
  };
  const show = () => setFen(chess.current.fen());

  /** Engine's turn: judge your last move first (its search is the evaluation), then play its reply. */
  async function reply(youMoves: number, promoted: boolean) {
    const e = engine.current;
    if (!e) return;
    setBusy(true);
    try {
      const lines = await e.search(chess.current.fen(), { movetime: THINK_MS, options: FULL });
      if (!alive.current) return;
      const top = lines[0];
      if (!top) return;
      const verdict = judge({ goal: drill.goal, ended: null, promoted, youCp: -scoreToCp(top.score), youMoves });
      if (verdict) return finish(verdict);
      const m = playUci(chess.current, top.uci);
      if (!m) return;
      setLast({ from: m.from, to: m.to });
      show();
      const after = judge({ goal: drill.goal, ended: endedOf(chess.current, drill.you), promoted: false, youCp: null, youMoves });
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
    const id = window.setTimeout(() => { if (chess.current.turn() !== drill.you) void reply(0, false); }, 0);
    return () => { alive.current = false; window.clearTimeout(id); engine.current = null; e.destroy(); };
    // reply reads refs and setters only; the drill never changes inside one mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function onMove(uci: string) {
    const m = playUci(chess.current, uci);
    if (!m) return;
    setLast({ from: m.from, to: m.to });
    setHint([]);
    show();
    const n = moves + 1;
    setMoves(n);
    const ended = endedOf(chess.current, drill.you);
    if (ended) return finish(judge({ goal: drill.goal, ended, promoted: !!m.promotion, youCp: null, youMoves: n }) ?? { done: 'lost', why: 'drawn' });
    void reply(n, !!m.promotion);
  }

  /** Takes back the engine's reply and your move. */
  function undo() {
    if (!chess.current.undo() || !chess.current.undo()) return;
    const prev = chess.current.history({ verbose: true }).at(-1);
    setLast(prev ? { from: prev.from, to: prev.to } : null);
    setHint([]); setMoves((n) => n - 1); show();
  }

  async function askHint() {
    const e = engine.current;
    if (!e || busy) return;
    // the drill's idea first, then the engine's move
    if (!idea) { setIdea(true); return; }
    setBusy(true);
    try {
      const lines = await e.search(chess.current.fen(), { movetime: 400, options: FULL });
      if (!alive.current) return;
      if (lines[0]) { const { from, to } = parseUci(lines[0].uci); setHint([{ from, to, tone: 'right' }]); }
      setBusy(false);
    } catch {
      if (alive.current) setFailed(true);
    }
  }

  const next = DRILLS[DRILLS.findIndex((d) => d.id === drill.id) + 1];
  const mine = fen.split(' ')[1] === drill.you;
  const status = failed ? t('endgame.loadError') : busy ? t('endgame.thinking') : result ? '' : t('endgame.yourMove');
  const lostText = result?.done === 'lost'
    ? t(result.why === 'slipped' ? `endgame.lost.slipped.${drill.goal === 'draw' ? 'draw' : 'win'}` : `endgame.lost.${result.why}`)
    : '';

  return (
    <div ref={root} className="fit-screen split" style={{ ['--chrome' as string]: '350px' }}>
      <header className="lesson-top">
        <Link to="/train/endgames" className="icon-btn back" aria-label={t('common.back')}><Icon name="back" size={22} /></Link>
        <h1 className="grow">{t(`endgame.${drill.id}.title`)}</h1>
      </header>
      <div className="row-between meta-row"><span className="badge">{drill.goal === 'draw' ? t('endgame.held', { n: moves, total: HOLD_MOVES }) : t('eg.move', { n: moves + (result ? 0 : 1) })}</span><span className="muted small">{t(`endgames.goal.${drill.goal}`, { n: HOLD_MOVES })}</span></div>
      <Board
        fen={fen}
        orientation={drill.you === 'w' ? 'white' : 'black'}
        interactive={!busy && !result && !failed && mine}
        onMove={onMove}
        highlights={last ? { [last.from]: ['last'], [last.to]: ['last'] } : {}}
        arrows={hint}
      />
      <div className="lesson-foot">
        {!result && <p className="muted small" style={{ margin: 0 }} role="status">{status}</p>}
        {!result && idea && <SheruSays><p><strong>{t('endgame.ideaLabel')}</strong> {t(`endgame.${drill.id}.idea`)}</p></SheruSays>}
        {!result && (
          <div className="btn-row px-tools">
            <HintBtn label={idea ? t('hint.more') : undefined} disabled={busy || !mine || failed} onClick={() => void askHint()} />
            <Ctl icon="undo" label={t('eg.undo')} disabled={busy || !mine || moves === 0} onClick={undo} />
            <LookFirstButton fen={fen} disabled={busy || !mine || failed} className="ctl" />
            <Ctl icon="redo" label={t('endgame.retry')} onClick={onRetry} />
          </div>
        )}
        {result && (
          <>
            <div className={`explain-panel ${result.done === 'won' ? 'solved' : 'revealed'}`}>
              <p className={`feedback fb-${result.done === 'won' ? 'right' : 'answer'}`} role="status">{result.done === 'won' ? t('endgame.won') : lostText}</p>
              <p><strong>{t('endgame.ideaLabel')}</strong> {t(`endgame.${drill.id}.idea`)}</p>
            </div>
            {result.done === 'won' && <CoachNext />}
            {result.done === 'won' && next && <Link className="btn btn-ico" to={`/train/endgames/${next.id}`}><Ico name="next" /><span>{t('endgame.next')}</span></Link>}
            {result.done === 'lost' && <button type="button" className="btn btn-ico" onClick={onRetry}><Ico name="retry" /><span>{t('endgame.retry')}</span></button>}
            <Link className="btn secondary btn-ico" to="/train/endgames"><Ico name="back" /><span>{t('endgame.back')}</span></Link>
          </>
        )}
      </div>
    </div>
  );
}
