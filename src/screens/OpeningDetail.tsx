import tactics from '../openings/tactics.json';
import { Ctl } from './gameParts';
import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useLiveQuery } from 'dexie-react-hooks';
import { TopBack } from '../ui/TopBack';
import { Parts } from '../ui/Parts';
import { Piece } from '../ui/Piece';
import { Board, type Arrow, type HighlightKind } from '../chess/Board';
import type { Square } from '../chess/exercise/types';
import { db } from '../progress/db';
import { MiniBoard } from '../openings/MiniBoard';
import { useOpenings } from '../openings/useOpenings';
import { nameAt, type OpeningLine, type Side } from '../openings/data';
import { matchesQuery } from '../openings/filter';
import { moveText, replay } from '../openings/replay';
import { addLines, essentialLines, removeFamily, removeLine, setFamilySide } from '../openings/store';
import { INTERVALS, type Card } from '../openings/srs';
import { Confirm } from '../ui/Confirm';
import { Empty } from '../ui/Empty';
import { LoadFailed, Loading } from '../ui/Loading';
import { Icon } from '../app/Icon';
import { Ico } from '../ui/Ico';

const NO_CARDS: Card[] = [];
const PAGE = 12;
const ideaKey = (famId: string) => `opening.idea.${famId}`;

/** One opening: a board you can step through, how to add it to your repertoire, and every variation with its thumbnail. */
export default function OpeningDetail() {
  const { famId = '' } = useParams();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { t, i18n } = useTranslation();
  const { data, failed } = useOpenings();
  const fam = data?.famById.get(famId);
  const chosen = fam?.lines.find((l) => l.id === params.get('line')) ?? fam?.base;
  const [pos, setPos] = useState<{ line: string; at: number } | null>(null);
  const [query, setQuery] = useState('');
  const [shown, setShown] = useState(PAGE);
  const [trainSide, setTrainSide] = useState<Side | null>(null);
  const [removing, setRemoving] = useState(false);

  const rep = useLiveQuery(() => db.openingRep.get(famId), [famId]);
  const cards = useLiveQuery(() => db.openingCards.where('famId').equals(famId).toArray(), [famId]) ?? NO_CARDS;
  const byId = useMemo(() => new Map(cards.map((c) => [c.id, c])), [cards]);
  const rp = chosen ? replay(chosen.uci) : null;

  if (failed) return <LoadFailed to="/train/openings" title={t('train.openings')} />;
  if (!data) return <Loading to="/train/openings" title={t('train.openings')} />;
  if (!fam || !chosen || !rp) {
    return (
      <div className="fit-screen">
        <TopBack to="/train/openings" title={t('train.openings')} />
        <Empty><p>{t('openings.notFound')}</p><Link className="btn" to="/train/openings">{t('openings.title')}</Link></Empty>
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
  const other: Side = side === 'w' ? 'b' : 'w';
  const turn = `${t('openings.playAs')}: ${t(side === 'w' ? 'openings.white' : 'openings.black')}`;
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
      <TopBack to="/train/openings" title={fam.name}>
        <span className="count-chip phone-only">{chosen.eco}</span>
        {inRep && <button type="button" className="ico-btn" aria-label={t('openings.remove')} title={t('openings.remove')} onClick={() => setRemoving(true)}><Ico name="trash" size={22} /></button>}
      </TopBack>
      <Parts className="op-parts always" label={fam.name} go={chosen.id} parts={[
        { id: 'learn', tab: t('openings.tab.learn'), body: (
          <div className="op-detail-grid">
            <div className="op-board-col">
              <div className="op-board">
                <Board fen={fen} orientation={side === 'w' ? 'white' : 'black'} interactive={false} highlights={highlights} arrows={arrows} />
              </div>
              <div className="op-controls" role="group" aria-label={t('openings.stepper')}>
                <Ctl icon="first" label={t('openings.first')} disabled={at === 0} onClick={() => setPly(0)} />
                <Ctl icon="prev" label={t('openings.prev')} disabled={at === 0} onClick={() => setPly(Math.max(0, at - 1))} />
                <span className="op-now" aria-live="polite">{at === 0 ? t('openings.startPos') : posName && posName !== chosen.name ? posName : `${Math.ceil(at / 2)}${at % 2 ? '.' : '...'} ${rp.sans[at - 1]}`}</span>
                <Ctl icon="fwd" label={t('openings.next')} disabled={at >= chosen.plies} onClick={() => setPly(Math.min(chosen.plies, at + 1))} />
                <Ctl icon="last" label={t('openings.last')} disabled={at >= chosen.plies} onClick={() => setPly(chosen.plies)} />
              </div>
            </div>

            <div className="op-info stack">
              {chosen.variation && <h2 className="display">{chosen.variation}</h2>}
              <p className="op-line wide-only"><span className="count-chip">{chosen.eco}</span> {moveText(rp.sans)}</p>
              {hasIdea && chosen.id === fam.base.id && <p className="op-idea">{t(ideaKey(fam.id))}</p>}
              <div className="foot-row">
                {inRep
                  ? <Link className="btn" to={`/train/openings/drill?fam=${fam.id}`}>{t('openings.trainThis')}</Link>
                  : <button type="button" className="btn" onClick={() => void addAndTrain(essentialLines(fam))}>{t('openings.addTrain', { count: essentialLines(fam).length })}</button>}
                <button type="button" className="btn secondary sq" aria-label={turn} title={turn} onClick={() => (inRep ? void setFamilySide(fam.id, other) : setTrainSide(other))}><Piece code={side === 'w' ? 'wK' : 'bK'} size={34} /></button>
              </div>
              <div className="big-rows">
                {fam.id in tactics && <Link className="big-row" to={`/train/openings/${fam.id}/tactics`}><Icon name="talwar" size={26} />{t('openings.traps')}</Link>}
                <Link className="big-row" to={`/analyze/classics?o=${chosen.id}`}><Icon name="trophy" size={26} />{t('openings.model')}</Link>
              </div>
            </div>
          </div>
        ) },
        { id: 'lines', tab: t('openings.tab.lines', { n: fam.lines.length }), body: (
          <>
            <h2>{t('openings.tab.lines', { n: fam.lines.length })}</h2>
            <div className="op-find">
              {fam.lines.length > 12 && <input className="input" type="search" value={query} onChange={(e) => { setQuery(e.target.value); setShown(PAGE); }} placeholder={t('openings.searchHere')} aria-label={t('openings.searchHere')} />}
              {cards.length < fam.lines.length && <button type="button" className="btn secondary compact" onClick={() => void addLines(fam, side, fam.lines)}>{t('openings.addAll')}</button>}
            </div>
            {inRep && <p className="muted small">{t('openings.inRep', { have: cards.length, total: fam.lines.length })}</p>}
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
                        <span className="muted small">{[l.eco, t('openings.card.moves', { count: Math.ceil(l.plies / 2) }), card && card.reps > 0 && t('openings.box', { n: card.box, days: INTERVALS[card.box] })].filter(Boolean).join(' · ')}</span>
                      </span>
                    </button>
                    <button type="button" className="chip op-toggle" aria-pressed={!!card} aria-label={t(card ? 'openings.removeLine' : 'openings.addLine', { name: l.name })} title={t(card ? 'openings.removeLine' : 'openings.addLine', { name: l.name })} onClick={() => void toggleLine(l)}>
                      <Ico name={card ? 'check' : 'plus'} size={20} />
                    </button>
                  </li>
                );
              })}
            </ul>
            {visible.length === 0 && <p className="muted">{t('openings.none')}</p>}
            {visible.length > shown && <button type="button" className="btn secondary" onClick={() => setShown((n) => n + PAGE * 2)}>{t('openings.more')}</button>}
          </>
        ) },
      ]} />
      {removing && <Confirm title={t('openings.removeQ')} body={t('openings.removeBody')} yes={t('studies.delete')} icon="trash" onYes={() => { setRemoving(false); void removeFamily(fam.id); }} onNo={() => setRemoving(false)} />}
    </div>
  );
}
