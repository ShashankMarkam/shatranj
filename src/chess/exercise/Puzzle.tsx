import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { orientationFor } from '../moves';
import { Board, type HighlightKind } from '../Board';
import { fenAfter, parseUci, sanOf } from '../moves';
import { checkPuzzleMove, puzzleDone } from './checkAnswer';
import type { ExerciseProps } from './shared';
import type { PuzzleExercise, Square, Uci } from './types';

const REPLY_DELAY_MS = 400;

interface PuzzleState {
  ply: number; // index in `line` of the player's next move
  fen: string; // position before that move
  last: { uci: Uci; ok: boolean } | null;
  reply: string | null; // SAN of the site's last reply
}

export function Puzzle({ exercise: ex, status, shake, onRight, onWrong, onIllegal }: ExerciseProps<PuzzleExercise>) {
  const orientation = orientationFor(ex.fen);
  const { t } = useTranslation();
  const [s, setS] = useState<PuzzleState>({ ply: 0, fen: ex.fen, last: null, reply: null });
  const [busy, setBusy] = useState(false);
  // A wrong move is shown briefly, then taken back; the puzzle position itself never changes.
  const [wrong, setWrong] = useState<{ fen: string; uci: Uci } | null>(null);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((id) => window.clearTimeout(id)), []);
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));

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
      onWrong();
      later(() => {
        setWrong(null); // take it back, same position
        setBusy(false);
      }, 700);
      return;
    }
    if (puzzleDone(ex, s.ply)) {
      setS({ ply: s.ply + 1, fen: after, last: { uci, ok: true }, reply: s.reply });
      onRight();
      return;
    }
    // Right, and the site replies after a short pause.
    const reply = ex.line[s.ply + 1];
    setS({ ...s, fen: after, last: { uci, ok: true } });
    setBusy(true);
    later(() => {
      setS({ ply: s.ply + 2, fen: fenAfter(after, reply) ?? after, last: { uci: reply, ok: true }, reply: sanOf(after, reply) });
      setBusy(false);
    }, REPLY_DELAY_MS);
  }

  // Revealed: show the rest of the line played out, with arrows for the moves.
  let fen = wrong ? wrong.fen : s.fen;
  let last = wrong ? { uci: wrong.uci, ok: false } : s.last;
  const arrows: { from: Square; to: Square; tone: 'right' | 'muted' }[] = [];
  if (status === 'revealed') {
    fen = s.fen;
    for (let i = s.ply; i < ex.line.length; i++) {
      const { from, to } = parseUci(ex.line[i]);
      arrows.push({ from, to, tone: i % 2 === 0 ? 'right' : 'muted' });
      fen = fenAfter(fen, ex.line[i]) ?? fen;
    }
    last = { uci: ex.line[ex.line.length - 1], ok: true };
  }

  const highlights: Record<Square, HighlightKind[]> = {};
  if (last) {
    const { from, to } = parseUci(last.uci);
    highlights[from] = ['last'];
    highlights[to] = [last.ok ? 'last' : 'wrong'];
  }

  return (
    <div className="stack">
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
      {s.reply && status === 'active' && (
        <p className="muted small" aria-live="polite">{t('screen.lesson.opponentMoved', { move: s.reply })}</p>
      )}
    </div>
  );
}
