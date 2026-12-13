import { useEffect, useRef, useState } from 'react';
import { orientationFor } from '../moves';
import { Board, type HighlightKind } from '../Board';
import { fenAfter, parseUci } from '../moves';
import { checkMakeMove } from './checkAnswer';
import { whyWrong } from '../why';
import type { ExerciseProps } from './shared';
import type { MakeMoveExercise, Square, Uci } from './types';

export function MakeMove({ exercise: ex, status, shake, onRight, onWrong, onIllegal }: ExerciseProps<MakeMoveExercise>) {
  const orientation = orientationFor(ex.fen);
  // The move currently shown on the board (a right move, or a wrong one about to be taken back).
  const [played, setPlayed] = useState<{ uci: Uci; ok: boolean } | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  function handleMove(uci: Uci) {
    const verdict = checkMakeMove(ex, uci);
    if (verdict === 'illegal') {
      onIllegal();
      return;
    }
    if (verdict === 'right') {
      setPlayed({ uci, ok: true });
      onRight();
      return;
    }
    setPlayed({ uci, ok: false });
    onWrong(whyWrong(ex.fen, uci, ex.goal));
    timer.current = window.setTimeout(() => setPlayed(null), 700); // take it back
  }

  const shown: { uci: Uci; ok: boolean } | null =
    status === 'revealed' ? { uci: ex.correct[0], ok: true } : played;
  const fen = shown ? (fenAfter(ex.fen, shown.uci) ?? ex.fen) : ex.fen;
  const highlights: Record<Square, HighlightKind[]> = {};
  if (shown) {
    const { from, to } = parseUci(shown.uci);
    highlights[from] = ['last'];
    highlights[to] = [shown.ok ? 'right' : 'wrong'];
  }
  const arrows = status === 'revealed' ? [{ from: parseUci(ex.correct[0]).from, to: parseUci(ex.correct[0]).to, tone: 'right' as const }] : [];

  return (
    <Board
        orientation={orientation}
      fen={fen}
      onMove={handleMove}
      onIllegal={onIllegal}
      highlights={highlights}
      arrows={arrows}
      interactive={status === 'active' && !played}
      shake={shake}
    />
  );
}
