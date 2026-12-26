import { useTranslation } from 'react-i18next';
import type { Why } from '../chess/why';
import { storyOf } from '../chess/story';
import { Icon } from '../app/Icon';
import { Bubble } from './Stage';
import { START } from '../chess/parseInput';
import { Piece } from './Piece';
import { MiniBoard } from '../openings/MiniBoard';
import { fenAfter } from '../chess/moves';

export type PuzzleFeedback = 'none' | 'hint' | 'step' | 'tryAgain' | 'right' | 'answer' | 'illegal';

/** What a line does on this very board, in words; nothing when the board cannot prove it. */
export function useStory(): (fen: string, line: string[]) => string {
  const { t } = useTranslation();
  const name = (p?: string) => (p ? t(`piece.${p}`) : '');
  return (fen, line) => storyOf(fen, line).map(({ key, params: p }) => t(`story.${key}`, { ...p, piece: name(p.piece), by: name(p.by), a: name(p.a), b: name(p.b), front: name(p.front), back: name(p.back), taken: name(p.taken) })).join(' ');
}

/** Sheru over a puzzle: whose move it is, then why a try failed, then what made the answer work. */
export function PuzzleSays({ white, feedback, said: words = '', why, idea, fen, line }: { white: boolean; feedback: PuzzleFeedback; /** The hint in words, or the move the other side just played. */ said?: string; why?: Why | null; /** The general idea, for a line the board itself cannot explain. */ idea?: string | null; fen: string; line: string[] }) {
  const { t } = useTranslation();
  const name = (p?: string) => (p ? t(`piece.${p}`) : '');
  const story = useStory();
  const said = { none: '', hint: '', step: t('puzzle.step'), tryAgain: t('puzzle.tryAgain'), right: t('puzzle.right'), answer: t('puzzle.shown'), illegal: t('puzzle.illegal') }[feedback];
  const done = feedback === 'right' || feedback === 'answer';
  const tell = done ? story(fen, line) : '';
  const more = feedback === 'tryAgain' ? (why ? t(`why.${why.kind}`, { piece: name(why.piece), attacker: name(why.attacker), square: why.square ?? '' }) : t('puzzle.look'))
    : done ? tell || (idea ? t(idea) : '') : feedback === 'step' ? t('puzzle.replied', { move: words }) : '';
  return (
    <div className="prompt" aria-live="polite">
      <Bubble>{said
        ? <p className="told"><strong className={`fb-${feedback}`}>{said}</strong>{more && ` ${more}`}</p>
        : feedback === 'hint' ? <h1><Icon name="bulb" size={30} />{words}</h1>
        : <h1><Piece code={white ? 'wK' : 'bK'} size={30} />{t(white ? 'puzzle.whiteToMove' : 'puzzle.blackToMove')}</h1>}</Bubble>
    </div>
  );
}

/** Beside a page without a board of its own, on a wide screen: how the last position finished, or the starting position. It takes the place of the frame's own board. */
export function LastBoard({ fen = START, line = [], flip = fen.split(' ')[1] === 'b' }: { fen?: string; line?: string[]; flip?: boolean }) {
  const end = line.reduce((f, uci) => fenAfter(f, uci) ?? f, fen);
  return <div className="desk-board"><MiniBoard board={end.split(' ')[0]} flip={flip} /></div>;
}
