import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useLiveQuery } from 'dexie-react-hooks';
import { TopBack } from '../ui/TopBack';
import { Segmented } from '../ui/Segmented';
import { Board, type Arrow, type HighlightKind } from '../chess/Board';
import type { Square } from '../chess/exercise/types';
import { db } from '../progress/db';
import { MiniBoard } from '../openings/MiniBoard';
import { SideMark } from '../openings/SideMark';
import { useOpenings } from '../openings/useOpenings';
import { nameAt, type OpeningLine, type Side } from '../openings/data';
import { matchesQuery } from '../openings/filter';
import { moveText, replay } from '../openings/replay';
import { addLines, essentialLines, removeFamily, removeLine, setFamilySide } from '../openings/store';
import { INTERVALS, type Card } from '../openings/srs';
import { Empty } from '../ui/Empty';

const NO_CARDS: Card[] = [];
const PAGE = 30;
const ideaKey = (famId: string) => `opening.idea.${famId}`;

/** One opening: a board you can step through, how to add it to your repertoire, and every variation with its thumbnail. */
export default function OpeningDetail() {
  const { famId = '' } = useParams();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { t, i18n } = useTranslation();
  const { data, failed, retry } = useOpenings();
  const fam = data?.famById.get(famId);
  const chosen = fam?.lines.find((l) => l.id === params.get('line')) ?? fam?.base;
  const [pos, setPos] = useState<{ line: string; at: number } | null>(null);
  const [query, setQuery] = useState('');
  const [shown, setShown] = useState(PAGE);
  const [trainSide, setTrainSide] = useState<Side | null>(null);

  const rep = useLiveQuery(() => db.openingRep.get(famId), [famId]);
  const cards = useLiveQuery(() => db.openingCards.where('famId').equals(famId).toArray(), [famId]) ?? NO_CARDS;
  const byId = useMemo(() => new Map(cards.map((c) => [c.id, c])), [cards]);
  const rp = chosen ? replay(chosen.uci) : null;

  if (failed) {
    return (
      <div className="fit-screen">
        <TopBack to="/train/openings" title={t('train.openings')} />
        <div className="card stack"><p>{t('train.loadError')}</p><button type="button" className="btn secondary" onClick={retry}>{t('train.retry')}</button></div>
      </div>
    );
  }
  if (!data) return <div className="fit-screen"><TopBack to="/train/openings" title={t('train.openings')} /><p className="muted" role="status">{t('train.loading')}</p></div>;
  if (!fam || !chosen || !rp) {
    return (
      <div className="fit-screen">
        <TopBack to="/train/openings" title={t('train.openings')} />
        <Empty pose="worried"><p>{t('openings.notFound')}</p><Link className="btn" to="/train/openings">{t('openings.title')}</Link></Empty>
      </div>
    );
  }

  // A newly chosen line starts at its last move.
  const at = pos && pos.line === chosen.id ? pos.at : chosen.plies;
  const setPly = (n: number) => setPos({ line: chosen.id, at: n });
  const fen = rp.fens[at];
  const side: Side = rep?.side ?? trainSide ?? fam.side;
  const posName = nameAt(data, chosen.uci.slice(0, at));
  const last = at > 0 ? chosen.uci[at - 1] : null;
  const highlights: Partial<Record<Square, HighlightKind[]>> = last ? { [last.slice(0, 2)]: ['last'], [last.slice(2, 4)]: ['last'] } : {};
  const arrows: Arrow[] = at < chosen.plies ? [{ from: chosen.uci[at].slice(0, 2), to: chosen.uci[at].slice(2, 4), tone: 'muted' }] : [];
  const inRep = !!rep;
  const hasIdea = i18n.exists(ideaKey(fam.id));
  const visible = fam.lines.filter((l) => matchesQuery(l.name, l.eco, query));

  async function addAndTrain(lines: OpeningLine[]) {
    await addLines(fam!, side, lines);
    navigate(`/train/openings/drill?fam=${fam!.id}`);
  }

  async function toggleLine(l: OpeningLine) {
    if (byId.has(l.id)) await removeLine(fam!.id, l.id);
    else await addLines(fam!, side, [l]);
  }

  return (
    <div className="op-detail">
      <TopBack to="/train/openings" title={fam.name} />
      <div className="op-detail-grid">
        <div className="op-board-col">
          <div className="op-board">
            <Board fen={fen} orientation={side === 'w' ? 'white' : 'black'} interactive={false} highlights={highlights} arrows={arrows} />
          </div>
          <div className="op-controls" role="group" aria-label={t('openings.stepper')}>
            <button type="button" className="icon-btn" aria-label={t('openings.first')} disabled={at === 0} onClick={() => setPly(0)}>⏮</button>
            <button type="button" className="icon-btn" aria-label={t('openings.prev')} disabled={at === 0} onClick={() => setPly(Math.max(0, at - 1))}>◀</button>
            <span className="op-now" aria-live="polite">{posName ?? t('openings.startPos')}</span>
            <button type="button" className="icon-btn" aria-label={t('openings.next')} disabled={at >= chosen.plies} onClick={() => setPly(Math.min(chosen.plies, at + 1))}>▶</button>
            <button type="button" className="icon-btn" aria-label={t('openings.last')} disabled={at >= chosen.plies} onClick={() => setPly(chosen.plies)}>⏭</button>
          </div>
        </div>

        <div className="op-info stack">
          <div>
            <h2 className="display">{chosen.name}</h2>
            <p className="op-chips">
              <span className="count-chip">{chosen.eco}</span>
              <SideMark side={side} withText />
              <span className="muted small">{t('openings.card.moves', { count: Math.ceil(chosen.plies / 2) })}</span>
            </p>
            <p className="op-line">{moveText(rp.sans)}</p>
          </div>

          {!inRep && (
            <div className="stack">
              <p className="muted small">{t('openings.playAs')}</p>
              <Segmented<Side> label={t('openings.playAs')} value={side} onChange={setTrainSide}
                options={[{ value: 'w', label: t('openings.white') }, { value: 'b', label: t('openings.black') }]} />
              <button type="button" className="btn" onClick={() => void addAndTrain(essentialLines(fam))}>
                {t('openings.addTrain', { count: Math.min(fam.lines.length, essentialLines(fam).length) })}
              </button>
              {fam.lines.length > essentialLines(fam).length && (
                <button type="button" className="btn" onClick={() => void addAndTrain(fam.lines)}>{t('openings.addAllTrain', { count: fam.lines.length })}</button>
              )}
              <button type="button" className="btn secondary" onClick={() => void addLines(fam, side, essentialLines(fam))}>
                {t('openings.add', { count: Math.min(fam.lines.length, essentialLines(fam).length) })}
              </button>
              {fam.lines.length > essentialLines(fam).length && (
                <button type="button" className="btn secondary" onClick={() => void addLines(fam, side, fam.lines)}>{t('openings.addAll', { count: fam.lines.length })}</button>
              )}
            </div>
          )}
          {inRep && (
            <div className="stack">
              <p className="muted small">{t('openings.inRep', { have: cards.length, total: fam.lines.length })}</p>
              <Link className="btn" to={`/train/openings/drill?fam=${fam.id}`}>{t('openings.trainThis')}</Link>
              <Segmented<Side> label={t('openings.playAs')} value={side} onChange={(s) => void setFamilySide(fam.id, s)}
                options={[{ value: 'w', label: t('openings.white') }, { value: 'b', label: t('openings.black') }]} />
              {cards.length < fam.lines.length && (
                <button type="button" className="btn secondary" onClick={() => void addLines(fam, side, fam.lines)}>{t('openings.addAll', { count: fam.lines.length })}</button>
              )}
              <button type="button" className="btn secondary danger" onClick={() => void removeFamily(fam.id)}>{t('openings.remove')}</button>
            </div>
          )}
          {hasIdea && chosen.id === fam.base.id && <p className="hint"><span className="hint-tag">{t('openings.idea')}</span>{t(ideaKey(fam.id))}</p>}
        </div>
      </div>

      <h3 className="op-h">{t('openings.variations', { count: fam.lines.length })}</h3>
      {fam.lines.length > 12 && (
        <input className="input" type="search" value={query} onChange={(e) => { setQuery(e.target.value); setShown(PAGE); }} placeholder={t('openings.searchHere')} aria-label={t('openings.searchHere')} />
      )}
      <ul className="op-vars">
        {visible.slice(0, shown).map((l) => {
          const card = byId.get(l.id);
          const selected = l.id === chosen.id;
          return (
            <li key={l.id} className={`op-var${selected ? ' selected' : ''}`}>
              <button type="button" className="op-var-main" aria-pressed={selected} onClick={() => setParams(l.id === fam.base.id ? {} : { line: l.id }, { replace: true })}>
                <span className="op-thumb small"><MiniBoard board={l.board} flip={side === 'b'} /></span>
                <span className="grow">
                  <strong className="op-name">{l.variation || fam.name}</strong>
                  <span className="op-meta">
                    <span className="count-chip">{l.eco}</span>
                    <span className="muted small">{t('openings.card.moves', { count: Math.ceil(l.plies / 2) })}</span>
                    {card && card.reps > 0 && <span className="muted small">· {t('openings.box', { n: card.box, days: INTERVALS[card.box] })}</span>}
                  </span>
                </span>
              </button>
              <button type="button" className={`chip op-toggle`} aria-pressed={!!card} aria-label={t(card ? 'openings.removeLine' : 'openings.addLine', { name: l.name })} onClick={() => void toggleLine(l)}>
                {card ? '✓' : '+'}
              </button>
            </li>
          );
        })}
      </ul>
      {visible.length === 0 && <p className="muted">{t('openings.none')}</p>}
      {visible.length > shown && <button type="button" className="btn secondary" onClick={() => setShown((n) => n + PAGE * 2)}>{t('openings.more')}</button>}
    </div>
  );
}
