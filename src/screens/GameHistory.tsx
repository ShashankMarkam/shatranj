import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type GameRow } from '../progress/db';
import { showDate } from '../progress/dates';
import { TopBack } from '../ui/TopBack';
import { Segmented } from '../ui/Segmented';
import { Confirm } from '../ui/Confirm';
import { MiniBoard } from '../openings/MiniBoard';
import { Icon } from '../app/Icon';
import { Ico } from '../ui/Ico';
import { setLastGame } from '../engine/lastGame';
import { finalBoard, outcomeOf, toPgn, type Outcome } from '../games/store';
import { useProfile } from '../profile/profile';

type Filter = 'all' | Outcome;
const STEP = 20;
const SORTS = ['new', 'old', 'strong', 'long'] as const;
const SIDES = ['both', 'w', 'b', 'fav'] as const;

/** Your finished bot games, newest first. They live on this device only. A row opens the review. */
export default function GameHistory() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const games = useLiveQuery(() => db.games.orderBy('at').reverse().toArray(), []);
  const [filter, setFilter] = useState<Filter>('all');
  const [limit, setLimit] = useState(STEP);
  const [sort, setSort] = useState<(typeof SORTS)[number]>('new');
  const [side, setSide] = useState<(typeof SIDES)[number]>('both');
  const [q, setQ] = useState('');
  const me = useProfile();
  const [gone, setGone] = useState<GameRow | 'all' | null>(null); // what the player asked to delete
  const all = games ?? [];
  const count = (f: Filter) => (f === 'all' ? all.length : all.filter((g) => outcomeOf(g) === f).length);
  const nameOf = (id: string) => t(`bot.${id}`, { defaultValue: id });
  const shown = all
    .filter((g) => (filter === 'all' || outcomeOf(g) === filter) && (side === 'both' || (side === 'fav' ? g.fav : g.you === side)) && nameOf(g.botId).toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a, b) => sort === 'old' ? a.at.localeCompare(b.at) : sort === 'strong' ? b.botRating - a.botRating : sort === 'long' ? b.moves.length - a.moves.length : 0); // `all` arrives newest first
  function exportPgn() {
    const url = URL.createObjectURL(new Blob([toPgn(shown, me.name || t('game.you'), nameOf)], { type: 'application/x-chess-pgn' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'shatranj-games.pgn';
    a.click();
    URL.revokeObjectURL(url);
  }
  const review = (g: GameRow) => {
    setLastGame({ moves: g.moves, you: g.you, botId: g.botId, botRating: g.botRating, result: g.result, times: g.times });
    navigate('/play/review');
  };
  const remove = () => {
    void (gone === 'all' ? db.games.clear() : gone?.id != null && db.games.delete(gone.id));
    setGone(null);
  };

  return (
    <section className="stack">
      <TopBack to="/play" title={t('hist.title')}>
        {shown.length > 0 && <button type="button" className="ico-btn" aria-label={t('hist.export')} title={t('hist.export')} onClick={exportPgn}><Ico name="download" size={22} /></button>}
        {all.length > 0 && <button type="button" className="ico-btn" aria-label={t('hist.clear')} title={t('hist.clear')} onClick={() => setGone('all')}><Ico name="trash" size={22} /></button>}
      </TopBack>
      {games && all.length === 0 ? (
        <div className="pg fin" style={{ justifyContent: 'center', alignItems: 'center' }}>
          <img className="sheru-av" src="/art/sheru-avatar.webp" alt="" width="96" height="96" />
          <h2 className="display">{t('hist.none')}</h2>
          <p className="muted">{t('hist.noneSub')}</p>
          <Link className="btn btn-ico" to="/play/game"><Ico name="play" /><span>{t('pl.sheru')}</span></Link>
          <Link className="btn secondary btn-ico" to="/play/friend"><Ico name="invite" /><span>{t('pl.invite')}</span></Link>
        </div>
      ) : (
        <>
          <Segmented<Filter> label={t('hist.filter')} value={filter} onChange={(f) => { setFilter(f); setLimit(STEP); }}
            options={(['all', 'won', 'lost', 'drew'] as const).map((f) => ({ value: f, label: `${t(`hist.${f}`)} ${count(f)}` }))} />
          <div className="g-tools">
            <input className="input" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('hist.search')} aria-label={t('hist.search')} />
            <select className="input" value={side} onChange={(e) => setSide(e.target.value as typeof side)} aria-label={t('hist.side')}>{SIDES.map((x) => <option key={x} value={x}>{t(`hist.side.${x}`)}</option>)}</select>
            <select className="input" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} aria-label={t('hist.sort')}>{SORTS.map((x) => <option key={x} value={x}>{t(`hist.sort.${x}`)}</option>)}</select>
          </div>
          {shown.length > 0 && (
            <ul className="panel g-list">
              {shown.slice(0, limit).map((g) => {
                const o = outcomeOf(g);
                return (
                  <li key={g.id}>
                    <button type="button" className="g-open" onClick={() => review(g)}>
                      <MiniBoard board={finalBoard(g.moves)} flip={g.you === 'b'} />
                      <span className="grow">
                        <strong>{t(`bot.${g.botId}`, { defaultValue: g.botId })} <span className="muted small">{g.botRating}</span></strong>
                        <span className="muted small">{g.tc === 'none' ? t('bs.noClock') : g.tc} · {t('studies.moves', { count: Math.ceil(g.moves.length / 2) })}</span>
                      </span>
                      <span className="g-end"><span className={`result-chip ${o}`}>{t(`hist.r.${o}`)}</span><span className="muted small">{showDate(g.at, i18n.language, { day: 'numeric', month: 'short' })}</span></span>
                    </button>
                    <button type="button" className="ico-btn star" aria-pressed={!!g.fav} aria-label={t('hist.star')} title={t('hist.star')} onClick={() => g.id != null && void db.games.update(g.id, { fav: !g.fav })}>★</button>
                    <button type="button" className="ico-btn" aria-label={t('hist.delete')} title={t('hist.delete')} onClick={() => setGone(g)}><Icon name="close" size={18} /></button>
                  </li>
                );
              })}
            </ul>
          )}
          {shown.length > limit && <button type="button" className="btn secondary" onClick={() => setLimit(limit + STEP)}>{t('common.more')}</button>}
        </>
      )}
      {gone && <Confirm title={t(gone === 'all' ? 'hist.clearQ' : 'hist.deleteQ')} body={t('hist.gone')} yes={t('studies.delete')} icon="trash" onYes={remove} onNo={() => setGone(null)} />}
    </section>
  );
}
