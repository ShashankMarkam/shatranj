import { useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Chess } from 'chess.js';
import { Board } from '../chess/Board';
import { TopBack } from '../ui/TopBack';
import { Ico } from '../ui/Ico';
import { Icon } from '../app/Icon';
import { useFitBoard } from '../ui/useFitBoard';
import { CLASSICS, type Classic } from '../content/classics';
import { BoardCtls, MoveList, MoveStrip } from './gameParts';

/** Famous games, move by move, with a jump to the analysis board or a game against the bot from any position. */
export default function Classics() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const game = CLASSICS.find((g) => g.id === params.get('g'));
  if (game) return <Replay key={game.id} game={game} />;
  return (
    <section className="page">
      <TopBack to="/analyze" title={t('classic.title')} />
      <div className="list-rows card-rows">
        {CLASSICS.map((g) => (
          <button key={g.id} type="button" onClick={() => setParams({ g: g.id })}>
            <Icon name="kitaab" size={30} />
            <span className="grow"><strong>{t(`classic.${g.id}`)}</strong><span className="muted small">{g.white} – {g.black}, {g.year}</span></span>
          </button>
        ))}
      </div>
    </section>
  );
}

function Replay({ game }: { game: Classic }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [at, setAt] = useState<number | null>(0);
  const [flipped, setFlipped] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useFitBoard(root);
  const plies = useMemo(() => {
    const c = new Chess();
    const list = [{ fen: c.fen(), from: '', to: '', san: '' }];
    for (const san of game.moves.split(' ')) {
      const m = c.move(san);
      list.push({ fen: c.fen(), from: m.from, to: m.to, san: m.san });
    }
    return list;
  }, [game]);
  const n = plies.length - 1;
  const now = plies[at ?? n];
  const highlights = now.from ? { [now.from]: ['last' as const], [now.to]: ['last' as const] } : {};
  return (
    <div ref={root} className="fit-screen split classic" style={{ ['--chrome' as string]: '300px' }}>
      <TopBack to="/analyze/classics" title={t(`classic.${game.id}`)}><button type="button" className="ico-btn phone-only" aria-label={t('gm.flip')} title={t('gm.flip')} onClick={() => setFlipped((f) => !f)}><Ico name="flip" size={22} /></button></TopBack>
      <p className="muted small">{game.white} – {game.black}, {game.year}</p>
      <Board fen={now.fen} orientation={flipped ? 'black' : 'white'} interactive={false} highlights={highlights} />
      <MoveStrip n={n} at={at} onAt={setAt}>
        <MoveList moves={plies.slice(1).map((p) => ({ san: p.san }))} label={t('game.moves')} current={(at ?? n) - 1} onPick={(i) => setAt(i + 1 >= n ? null : i + 1)} followEnd={false} />
      </MoveStrip>
      <div className="lesson-foot">
        <BoardCtls n={n} at={at} onAt={setAt} onFlip={() => setFlipped((f) => !f)} />
        <button type="button" className="btn secondary btn-ico" onClick={() => navigate(`/play/game?fen=${encodeURIComponent(now.fen)}`)}><Ico name="play" /><span>{t('classic.play')}</span></button>
      </div>
    </div>
  );
}
