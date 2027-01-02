import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Chess } from 'chess.js';
import { useTranslation } from 'react-i18next';
import { orientationFor } from '../moves';
import { Board, type HighlightKind } from '../Board';
import { fenAfter, parseUci, sanOf } from '../moves';
import { whyWrong } from '../why';
import { HintBtn } from '../../ui/bits';
import { LookFirstButton } from '../../ui/LookFirstButton';
import { checkPuzzleMove, puzzleDone } from './checkAnswer';
import type { ExerciseProps } from './shared';
import type { PuzzleExercise, Square, Uci } from './types';

const REPLY_DELAY_MS = 400;
const SHOW_STEP_MS = 1000;

interface PuzzleState {
  ply: number; // index in `line` of the player's next move
  fen: string; // position before that move
  last: { uci: Uci; ok: boolean } | null;
  reply: string | null; // SAN of the site's last reply
}

export function Puzzle({ exercise: ex, status, shake, onRight, onWrong, onIllegal, look = true, foot, onHint, onStep, tools }: ExerciseProps<PuzzleExercise> & { look?: boolean; foot?: ReactNode; /** Called with the hint in words; the page says it where Sheru already speaks. */ onHint?: (say: string) => void; /** A right move with more to come: called with the other side's reply. */ onStep?: (reply: string) => void; tools?: ReactNode }) {
  const orientation = orientationFor(ex.fen);
  const { t } = useTranslation();
  const [s, setS] = useState<PuzzleState>({ ply: 0, fen: ex.fen, last: null, reply: null });
  const [busy, setBusy] = useState(false);
  const [hint, setHint] = useState({ ply: 0, n: 0 }); // hints shown for the move at this ply
  const hintN = hint.ply === s.ply && status === 'active' ? hint.n : 0;
  const [shown, setShown] = useState(0); // solution moves played out so far, once the answer is revealed
  // A wrong move is shown briefly, then taken back; the puzzle position itself never changes.
  const [wrong, setWrong] = useState<{ fen: string; uci: Uci } | null>(null);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((id) => window.clearTimeout(id)), []);
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));
  const rest = ex.line.slice(s.ply);
  // Revealed: the solution plays out one move at a time, with one arrow for the move about to be played.
  useEffect(() => {
    if (status !== 'revealed') return;
    const id = window.setInterval(() => setShown((n) => Math.min(n + 1, rest.length)), SHOW_STEP_MS);
    return () => window.clearInterval(id);
  }, [status, rest.length]);

  function handleMove(uci: Uci) {
    const verdict = checkPuzzleMove(ex, s.ply, s.fen, uci);
    if (verdict === 'illegal') {
      onIllegal();
      return;
    }
    const after = fenAfter(s.fen, uci) ?? s.fen;
    if (verdict === 'wrong') {
      setWrong({ fen: after, uci });
      setBusy(true);
      onWrong(whyWrong(s.fen, uci));
      later(() => {
        setWrong(null); // take it back, same position
        setBusy(false);
      }, 700);
      return;
    }
    if (puzzleDone(ex, s.ply) || new Chess(after).isCheckmate()) {
      setS({ ply: s.ply + 1, fen: after, last: { uci, ok: true }, reply: s.reply });
      onRight();
      return;
    }
    // Right, and the site replies after a short pause.
    const reply = ex.line[s.ply + 1];
    setS({ ...s, fen: after, last: { uci, ok: true } });
    setBusy(true);
    later(() => {
      const san = sanOf(after, reply);
      setS({ ply: s.ply + 2, fen: fenAfter(after, reply) ?? after, last: { uci: reply, ok: true }, reply: onStep ? null : san });
      onStep?.(san);
      setBusy(false);
    }, REPLY_DELAY_MS);
  }

  let fen = wrong ? wrong.fen : s.fen;
  let last = wrong ? { uci: wrong.uci, ok: false } : s.last;
  const arrows: { from: Square; to: Square; tone: 'right' | 'muted' }[] = [];
  let solution = '';
  if (status === 'revealed') {
    fen = s.fen;
    const sans: string[] = [];
    let at = s.fen;
    for (const m of rest) { sans.push(sanOf(at, m) ?? m); at = fenAfter(at, m) ?? at; }
    solution = sans.join(' ');
    last = null;
    for (let i = 0; i < shown; i++) { fen = fenAfter(fen, rest[i]) ?? fen; last = { uci: rest[i], ok: true }; }
    if (shown < rest.length) { const { from, to } = parseUci(rest[shown]); arrows.push({ from, to, tone: 'right' }); }
  }

  const highlights: Record<Square, HighlightKind[]> = {};
  if (last) {
    const { from, to } = parseUci(last.uci);
    highlights[from] = ['last'];
    highlights[to] = [last.ok ? 'last' : 'wrong'];
  }

  const goal = ex.line[s.ply] && status === 'active' ? parseUci(ex.line[s.ply]) : null;
  if (hintN && goal && !last?.uci.startsWith(goal.from)) highlights[goal.from] = [...(highlights[goal.from] ?? []), 'last'];
  const note = status === 'revealed' && solution ? t('puzzle.solutionLine', { moves: solution }) : s.reply && status === 'active' ? t('screen.lesson.opponentMoved', { move: s.reply }) : '';
  const board = (
      <Board
        orientation={orientation}
        fen={fen}
        onMove={handleMove}
        onIllegal={onIllegal}
        highlights={highlights}
        arrows={status === 'revealed' ? arrows : []}
        interactive={status === 'active' && !busy}
        shake={shake}
      />
  );
  if (foot !== undefined) {
    return (
      <>
        <div className="px-board">{board}</div>
        <div className="lesson-foot">
          {note && <p className="muted small" style={{ margin: 0 }} aria-live="polite">{note}</p>}
          {foot}
          {status === 'active' && (onHint || look || tools) && (
            <div className="btn-row px-tools">
              {onHint && <HintBtn disabled={busy || hintN >= 2} label={hintN ? t('hint.more') : undefined} onClick={() => {
                if (!goal) return;
                setHint({ ply: s.ply, n: hintN + 1 });
                onHint(hintN ? t('hint.square', { to: goal.to }) : t('hint.piece', { piece: t(`piece.${new Chess(s.fen).get(goal.from as never)?.type ?? 'p'}`), from: goal.from }));
              }} />}
              {look && <LookFirstButton fen={s.fen} disabled={busy} className="ctl" />}
              {tools}
            </div>
          )}
        </div>
      </>
    );
  }
  return (
    <div className="stack">
      {board}
      {/* always take the line's room, so the board never moves when the opponent's reply or the solution appears */}
      <div className="puzzle-note-row">
        <p className="muted small puzzle-note" aria-live="polite">
          {note}
        </p>
        {look && status === 'active' && <LookFirstButton fen={s.fen} disabled={busy} />}
      </div>
    </div>
  );
}
