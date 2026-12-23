import { useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Chess } from 'chess.js';
import { playUci } from '../chess/moves';
import { MiniBoard } from '../openings/MiniBoard';
import { useOpenings } from '../openings/useOpenings';
import { nameAt } from '../openings/data';
import { Sheet } from '../ui/Sheet';
import { Ico } from '../ui/Ico';
import { PlayCtls } from './gameParts';
import { outcomeOf } from '../games/store';
import { endOf, nameOf, star, tcOf, useOpenReview, type PastGame } from '../games/past';

/** One finished game: play it through, see everything known about it, then review it, play again, star, save or delete it. */
export function GameSheet({ game: g, onClose, onSave, onDelete }: { game: PastGame; onClose: () => void; onSave: () => void; onDelete?: () => void }) {
  const { t, i18n } = useTranslation();
  const open = useOpenReview();
  const { data } = useOpenings();
  const boards = useMemo(() => {
    const c = new Chess();
    const out = [c.fen()];
    for (const u of g.moves) { if (!playUci(c, u)) break; out.push(c.fen()); }
    return out.map((f) => f.split(' ')[0]);
  }, [g.moves]);
  const end = boards.length - 1;
  const [at, setAt] = useState(end);
  const o = outcomeOf(g);
  const why = endOf(g);
  const by = g.rated && g.from !== undefined && g.to !== undefined ? g.to - g.from : null;
  const mine = g.times?.filter((_, i) => i % 2 === (g.you === 'w' ? 0 : 1)) ?? [];
  const when = new Date(g.at).toLocaleString(i18n.language.startsWith('hi') ? 'hi-IN' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  const facts: [string, ReactNode][] = [
    ['gs.opening', data && nameAt(data, g.moves.slice(0, 40))],
    ['gs.ended', why && t(`end.${why}`)],
    ['gs.side', t(g.you === 'w' ? 'hist.white' : 'hist.black')],
    ['gs.time', <>{tcOf(g, t)}{g.speed && ` · ${t(g.rated ? 'gs.rated' : 'gs.casual')}`}</>],
    ['studies.movesLabel', Math.ceil(g.moves.length / 2)],
    ['gs.rating', by !== null && <>{g.to} <b className={by >= 0 ? 'up' : 'down'}>{by >= 0 ? '+' : '−'}{Math.abs(by)}</b></>],
    ['review.accuracy', g.acc?.all != null && <><b>{g.acc.all}%</b>{g.theirAcc?.all != null && <span className="muted"> · {nameOf(g, t)} {g.theirAcc.all}%</span>}</>],
    ['gs.think', mine.length > 0 && t('gs.secs', { n: Math.round(Math.max(...mine)) })],
    ['gs.played', when],
  ];
  const again = !g.speed ? `/play/game?bot=${encodeURIComponent(g.botId)}` : g.botId === 'deleted' ? null : `/play/friend?to=${encodeURIComponent(g.botId)}`;
  return (
    <Sheet title={nameOf(g, t)} onClose={onClose} tall>
      <div className="gs-top">
        <span className={`result-chip ${o}`}>{t(`hist.r.${o}`)}</span>{g.botRating > 0 && <span className="muted num">{g.botRating}</span>}
        <span className="gs-acts">
          <button type="button" className="ico-btn star" aria-pressed={!!g.fav} aria-label={t('hist.star')} title={t('hist.star')} onClick={() => star(g)}>★</button>
          {again && <Link className="ico-btn" to={again} aria-label={t('gs.again')} title={t('gs.again')}><Ico name="swords" size={22} /></Link>}
          <button type="button" className="ico-btn" aria-label={t('gs.save')} title={t('gs.save')} onClick={onSave}><Ico name="download" size={22} /></button>
          {onDelete && <button type="button" className="ico-btn" aria-label={t('hist.delete')} title={t('hist.delete')} onClick={onDelete}><Ico name="trash" size={22} /></button>}
        </span>
      </div>
      <div className="sheet-fixed gs-board">
        <MiniBoard board={boards[at]} flip={g.you === 'b'} />
        <PlayCtls n={end} at={at} onAt={setAt} />
      </div>
      <dl className="gs-facts">{facts.map(([k, v]) => (v || v === 0) && <div key={k}><dt>{t(k)}</dt><dd>{v}</dd></div>)}</dl>
      <button type="button" className="btn btn-ico" onClick={() => open(g)}><Ico name="search" /><span>{t('go.review')}</span></button>
    </Sheet>
  );
}
