import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Chess } from 'chess.js';
import { Board, type HighlightKind } from '../chess/Board';
import { playUci } from '../chess/moves';
import { TopBack } from '../ui/TopBack';
import { MoveList } from './gameParts';
import { setLastGame } from '../engine/lastGame';

/** Over-the-board companion: tap the moves of a real game as you play it, then review it. */
export default function OverTheBoard() {
  const { t } = useTranslation();
  const go = useNavigate();
  const [moves, setMoves] = useState<string[]>([]);
  const [flipped, setFlipped] = useState(false);
  const path = useMemo(() => {
    const c = new Chess();
    const sans: string[] = [];
    for (const u of moves) {
      const m = playUci(c, u);
      if (!m) break;
      sans.push(m.san);
    }
    return { fen: c.fen(), sans, over: c.isGameOver(), mate: c.isCheckmate(), turn: c.turn() };
  }, [moves]);
  const last = moves[moves.length - 1];
  const highlights = useMemo(() => {
    const h: Record<string, HighlightKind[]> = {};
    if (last) { h[last.slice(0, 2)] = ['last']; h[last.slice(2, 4)] = ['last']; }
    return h;
  }, [last]);
  const finish = () => {
    // A mate gives its own result; anything else is kept as unfinished and reviewed as played.
    const result = path.mate ? (path.turn === 'w' ? '0-1' : '1-0') : path.over ? '1/2-1/2' : '*';
    setLastGame({ moves, you: 'w', botId: 'otb', botRating: 0, result });
    go('/play/review');
  };
  const status = path.mate ? t('otb.mate') : path.over ? t('otb.draw') : t(path.turn === 'w' ? 'otb.white' : 'otb.black');
  return (
    <div className="game review" style={{ ['--chrome' as string]: '430px' }}>
      <TopBack to="/play" title={t('otb.title')} />
      <div className="game-grid">
        <div className="game-board">
          <Board fen={path.fen} orientation={flipped ? 'black' : 'white'} onMove={(u) => setMoves([...moves, u])} highlights={highlights} />
        </div>
        <aside className="game-side">
          <p className="muted">{t('otb.intro')}</p>
          <p className="eyebrow" role="status">{status}</p>
          <h2 className="side-h">{t('game.moves')}</h2>
          <MoveList moves={path.sans.map((san) => ({ san }))} label={t('game.moves')} empty={t('otb.empty')} />
          <div className="lesson-foot">
            <div className="nav4">
              <button type="button" className="btn secondary compact" disabled={!moves.length} onClick={() => setMoves(moves.slice(0, -1))}>{t('otb.undo')}</button>
              <button type="button" className="btn secondary compact" onClick={() => setFlipped(!flipped)}>{t('analysis.flip')}</button>
            </div>
            <button type="button" className="btn" disabled={moves.length < 2} onClick={finish}>{t('otb.finish')}</button>
          </div>
        </aside>
      </div>
    </div>
  );
}
