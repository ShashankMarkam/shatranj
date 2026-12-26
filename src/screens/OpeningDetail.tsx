import tactics from '../openings/tactics.json';
import { Ctl } from './gameParts';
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
const PAGE = 30;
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
        {inRep && <button type="button" className="ico-btn" aria-label={t('openings.remove')} title={t('openings.remove')} onClick={() => setRemoving(true)}><Ico name="trash" size={22} /></button>}
      </TopBack>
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
          <p className="op-line"><span className="count-chip">{chosen.eco}</span> {moveText(rp.sans)}</p>
          <div className="row-between">
            <span>{t('openings.playAs')}</span>
            <Segmented<Side> label={t('openings.playAs')} value={side} onChange={(s) => (inRep ? void setFamilySide(fam.id, s) : setTrainSide(s))}
              options={[{ value: 'w', label: t('openings.white') }, { value: 'b', label: t('openings.black') }]} />
          </div>
          {inRep
            ? <Link className="btn" to={`/train/openings/drill?fam=${fam.id}`}>{t('openings.trainThis')}</Link>
            : <button type="button" className="btn" onClick={() => void addAndTrain(essentialLines(fam))}>{t('openings.addTrain', { count: essentialLines(fam).length })}</button>}
          {hasIdea && chosen.id === fam.base.id && <p className="hint"><span className="hint-tag">{t('openings.idea')}</span>{t(ideaKey(fam.id))}</p>}
          {fam.id in tactics && <Link className="h-due" to={`/train/openings/${fam.id}/tactics`}><Icon name="talwar" size={26} /><strong>{t('openings.tactics')}</strong><Ico name="fwd" /></Link>}
          <Link className="h-due" to={`/analyze/classics?o=${chosen.id}`}><Icon name="trophy" size={26} /><strong>{t('lib.model')}</strong><Ico name="fwd" /></Link>
        </div>
      </div>

      <div className="row-between op-h">
        <h3>{t('openings.variations', { count: fam.lines.length })}</h3>
        {cards.length < fam.lines.length && <button type="button" className="btn secondary compact" onClick={() => void addLines(fam, side, fam.lines)}>{t('openings.addAll')}</button>}
      </div>
      {inRep && <p className="muted small">{t('openings.inRep', { have: cards.length, total: fam.lines.length })}</p>}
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
      {removing && <Confirm title={t('openings.removeQ')} body={t('openings.removeBody')} yes={t('studies.delete')} icon="trash" onYes={() => { setRemoving(false); void removeFamily(fam.id); }} onNo={() => setRemoving(false)} />}
    </div>
  );
}
