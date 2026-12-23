import { useTranslation } from 'react-i18next';
import type { Why } from '../chess/why';
import { Bubble } from './Stage';
import { START } from '../chess/parseInput';
import { Piece } from './Piece';
import { MiniBoard } from '../openings/MiniBoard';
import { fenAfter } from '../chess/moves';

export type PuzzleFeedback = 'none' | 'tryAgain' | 'right' | 'answer' | 'illegal';

/** Sheru over a puzzle: whose move it is, then why a try failed, then what made the answer work. */
export function PuzzleSays({ white, feedback, why, idea }: { white: boolean; feedback: PuzzleFeedback; why?: Why | null; idea?: string | null }) {
  const { t } = useTranslation();
  const name = (p?: string) => (p ? t(`piece.${p}`) : '');
  const said = { none: '', tryAgain: t('puzzle.tryAgain'), right: t('puzzle.right'), answer: t('puzzle.shown'), illegal: t('puzzle.illegal') }[feedback];
  const more = feedback === 'tryAgain' ? (why ? t(`why.${why.kind}`, { piece: name(why.piece), attacker: name(why.attacker), square: why.square ?? '' }) : t('puzzle.look'))
    : (feedback === 'right' || feedback === 'answer') && idea ? t(idea) : '';
  return (
    <div className="prompt" aria-live="polite">
      <Bubble>{said
        ? <p className="told"><strong className={`fb-${feedback}`}>{said}</strong>{more && ` ${more}`}</p>
        : <h1><Piece code={white ? 'wK' : 'bK'} size={30} />{t(white ? 'puzzle.whiteToMove' : 'puzzle.blackToMove')}</h1>}</Bubble>
    </div>
  );
}

/** Beside a page without a board of its own, on a wide screen: how the last position finished, or the starting position. It takes the place of the frame's own board. */
export function LastBoard({ fen = START, line = [], flip = fen.split(' ')[1] === 'b' }: { fen?: string; line?: string[]; flip?: boolean }) {
  const end = line.reduce((f, uci) => fenAfter(f, uci) ?? f, fen);
  return <div className="desk-board"><MiniBoard board={end.split(' ')[0]} flip={flip} /></div>;
}
