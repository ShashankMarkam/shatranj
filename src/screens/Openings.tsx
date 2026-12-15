import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useLiveQuery } from 'dexie-react-hooks';
import { Icon } from '../app/Icon';
import { TopBack } from '../ui/TopBack';
import { Sheet } from '../ui/Sheet';
import { Segmented } from '../ui/Segmented';
import { db } from '../progress/db';
import { today } from '../progress/clock';
import { MiniBoard } from '../openings/MiniBoard';
import { SideMark } from '../openings/SideMark';
import { useOpenings } from '../openings/useOpenings';
import {
  DEFAULT_FILTERS, activeFilterCount, filterFamilies, filterLines, sortFamilies, sortLines,
  type Filters, type SortBy, type ViewKind,
} from '../openings/filter';
import { countCards, type Card } from '../openings/srs';

const NO_CARDS: Card[] = [];
const PAGE = 24;
const SORTS: SortBy[] = ['featured', 'name', 'eco', 'shortest', 'longest', 'variations'];

/** The opening library: thumbnails, search, sort and filters. Tap one to see it and add it to your repertoire. */
export default function Openings() {
  const { t } = useTranslation();
  const { data, failed, retry } = useOpenings();
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [sort, setSort] = useState<SortBy>('featured');
  const [view, setView] = useState<ViewKind>('openings');
  const [shown, setShown] = useState(PAGE);
  const [open, setOpen] = useState(false);

  const cards = useLiveQuery(() => db.openingCards.toArray(), []) ?? NO_CARDS;
  const counts = countCards(cards, today());
  const mineFam = useMemo(() => new Set(cards.map((c) => c.famId)), [cards]);
  const mineLines = useMemo(() => new Set(cards.map((c) => c.id)), [cards]);

  const list = useMemo(() => {
    if (!data) return { fams: [], lines: [] };
    return {
      fams: sortFamilies(filterFamilies(data.families, filters, mineFam), sort),
      lines: view === 'variations' ? sortLines(filterLines(data.families, filters, mineFam, mineLines), sort) : [],
    };
  }, [data, filters, sort, view, mineFam, mineLines]);

  function update(next: Partial<Filters>) { setFilters((f) => ({ ...f, ...next })); setShown(PAGE); }
  const total = view === 'openings' ? list.fams.length : list.lines.length;
  const nFilters = activeFilterCount(filters);
  const canTrain = counts.due + counts.fresh > 0;

  return (
    <section className="op-page" aria-labelledby="screen-title">
      <TopBack to="/train" title={t('train.openings')} />
      <div className="cat-banner" style={{ ['--wash' as string]: 'var(--pink)' }}>
        <Icon name="kitaab" size={56} />
        <div>
          <h2 id="screen-title" className="display">{t('openings.title')}</h2>
          <p className="muted small">{data ? t('openings.stats', { families: data.families.length, lines: data.lineById.size }) : t('train.loading')}</p>
        </div>
      </div>

      <div className="card op-rep">
        <Icon name="kitaab" size={44} />
        <div className="grow">
          <strong>{t('openings.rep.title')}</strong>
          <span className="muted small block">
            {counts.total === 0 ? t('openings.rep.empty') : t('openings.rep.stats', { lines: counts.total, due: counts.due, fresh: counts.fresh })}
          </span>
        </div>
        {canTrain && <Link className="btn compact" to="/train/openings/drill">{t('openings.train')}</Link>}
      </div>

      <div className="op-tools">
        <input
          className="input op-search"
          type="search"
          value={filters.query}
          onChange={(e) => update({ query: e.target.value })}
          placeholder={t('openings.search')}
          aria-label={t('openings.search')}
        />
        <label className="op-sort">
          <span className="sr-only">{t('openings.sort')}</span>
          <select className="input" value={sort} onChange={(e) => { setSort(e.target.value as SortBy); setShown(PAGE); }} aria-label={t('openings.sort')}>
            {SORTS.map((s) => <option key={s} value={s}>{t(`openings.sort.${s}`)}</option>)}
          </select>
        </label>
        <button type="button" className="chip" onClick={() => setOpen(true)} aria-haspopup="dialog">
          {t('openings.filters')}{nFilters > 0 && <span className="count-chip">{nFilters}</span>}
        </button>
      </div>

      <Segmented<ViewKind>
        label={t('openings.view')}
        value={view}
        options={[
          { value: 'openings', label: t('openings.view.openings') },
          { value: 'variations', label: t('openings.view.variations') },
        ]}
        onChange={(v) => { setView(v); setShown(PAGE); }}
      />

      {failed && (
        <div className="card stack">
          <p>{t('train.loadError')}</p>
          <button type="button" className="btn secondary" onClick={retry}>{t('train.retry')}</button>
        </div>
      )}
      {!failed && !data && <p className="muted" role="status">{t('train.loading')}</p>}
      {data && (
        <>
          <p className="muted small" role="status">{t('openings.count', { shown: Math.min(shown, total), total })}</p>
          {total === 0 && (
            <div className="card stack center">
              <p>{t('openings.none')}</p>
              {(nFilters > 0 || filters.query) && <button type="button" className="btn secondary" onClick={() => setFilters(DEFAULT_FILTERS)}>{t('openings.filters.reset')}</button>}
            </div>
          )}
          <ul className="op-grid">
            {view === 'openings' && list.fams.slice(0, shown).map((f) => (
              <li key={f.id}>
                <Link className={`op-card eco-${f.eco[0]}`} to={`/train/openings/${f.id}`}>
                  <span className="op-thumb"><MiniBoard board={f.base.board} flip={f.side === 'b'} /></span>
                  <strong className="op-name">{f.name}</strong>
                  <span className="op-meta">
                    <span className="count-chip">{f.eco}</span>
                    <SideMark side={f.side} />
                    <span className="muted small">{t('openings.card.lines', { count: f.lines.length })}</span>
                    {f.featured > 0 && <span className="op-star" title={t('openings.card.featured')} aria-hidden="true">★</span>}
                    {mineFam.has(f.id) && <span className="op-badge" title={t('openings.card.inRep')}>✓</span>}
                  </span>
                </Link>
              </li>
            ))}
            {view === 'variations' && list.lines.slice(0, shown).map(({ line, fam }) => (
              <li key={line.id}>
                <Link className={`op-card eco-${line.eco[0]}`} to={`/train/openings/${fam.id}?line=${line.id}`}>
                  <span className="op-thumb"><MiniBoard board={line.board} flip={fam.side === 'b'} /></span>
                  <strong className="op-name">{line.name}</strong>
                  <span className="op-meta">
                    <span className="count-chip">{line.eco}</span>
                    <SideMark side={fam.side} />
                    <span className="muted small">{t('openings.card.moves', { count: Math.ceil(line.plies / 2) })}</span>
                    {mineLines.has(line.id) && <span className="op-badge" title={t('openings.card.inRep')}>✓</span>}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          {total > shown && (
            <button type="button" className="btn secondary" onClick={() => setShown((n) => n + PAGE * 2)}>{t('openings.more')}</button>
          )}
          <p className="muted small">{t('openings.credit')}</p>
        </>
      )}

      {open && (
        <Sheet title={t('openings.filters')} onClose={() => setOpen(false)}>
          <div className="stack">
            <h3 className="op-h">{t('openings.filters.side')}</h3>
            <Segmented<Filters['side']> label={t('openings.filters.side')} value={filters.side} onChange={(side) => update({ side })}
              options={[{ value: 'all', label: t('openings.any') }, { value: 'w', label: t('openings.white') }, { value: 'b', label: t('openings.black') }]} />
            <h3 className="op-h">{t('openings.filters.first')}</h3>
            <Segmented<Filters['first']> label={t('openings.filters.first')} value={filters.first} onChange={(first) => update({ first })}
              options={[
                { value: 'all', label: t('openings.any') }, { value: 'e4', label: '1.e4' }, { value: 'd4', label: '1.d4' },
                { value: 'c4', label: '1.c4' }, { value: 'Nf3', label: '1.Nf3' }, { value: 'other', label: t('openings.other') },
              ]} />
            <h3 className="op-h">{t('openings.filters.eco')}</h3>
            <Segmented<Filters['eco']> label={t('openings.filters.eco')} value={filters.eco} onChange={(eco) => update({ eco })}
              options={[{ value: 'all', label: t('openings.any') }, ...(['A', 'B', 'C', 'D', 'E'] as const).map((e) => ({ value: e, label: e }))]} />
            <p className="muted small">{t('openings.eco.help')}</p>
            <div className="op-toggles">
            <button type="button" className="chip" aria-pressed={filters.featured} onClick={() => update({ featured: !filters.featured })}>{t('openings.filters.featured')}</button>
            <button type="button" className="chip" aria-pressed={filters.mine} onClick={() => update({ mine: !filters.mine })}>{t('openings.filters.mine')}</button>
            </div>
            <div className="row-between sheet-foot">
              <button type="button" className="btn secondary compact" onClick={() => { setFilters((f) => ({ ...DEFAULT_FILTERS, query: f.query })); setShown(PAGE); }}>{t('openings.filters.reset')}</button>
              <button type="button" className="btn compact" onClick={() => setOpen(false)}>{t('openings.filters.show', { count: total })}</button>
            </div>
          </div>
        </Sheet>
      )}
    </section>
  );
}
