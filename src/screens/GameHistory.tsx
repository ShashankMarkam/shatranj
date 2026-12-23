import { Fragment, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { db } from '../progress/db';
import { showDate } from '../progress/dates';
import { TopBack } from '../ui/TopBack';
import { Segmented } from '../ui/Segmented';
import { Confirm } from '../ui/Confirm';
import { Sheet } from '../ui/Sheet';
import { Waiting } from '../ui/Waiting';
import { ResultBar } from '../ui/Results';
import { LastBoard } from '../ui/PuzzleSays';
import { MiniBoard } from '../openings/MiniBoard';
import { useOpenings } from '../openings/useOpenings';
import { Ico } from '../ui/Ico';
import { finalBoard, outcomeOf, toPgn } from '../games/store';
import { endOf, nameOf, openingOf, tcOf, useGames, type PastGame } from '../games/past';
import type { Tally } from '../games/stats';
import { useProfile } from '../profile/profile';
import { GameSheet } from './GameSheet';

type Kind = 'all' | 'online' | 'bots' | 'fav';
const OPEN = { result: '', side: '', speed: '', opening: '', sort: 'new' };
const SORTS = ['new', 'old', 'strong', 'long', 'accurate'] as const;
const STEP = 20;

/** Every game you have finished, online and against bots, newest first. A row opens the game; on a wide screen the board beside the list shows it. */
export default function GameHistory() {
  const { t, i18n } = useTranslation();
  const games = useGames();
  const me = useProfile();
  const { data } = useOpenings();
  const [kind, setKind] = useState<Kind>('all');
  const [q, setQ] = useState('');
  const [f, setF] = useState(OPEN);
  const [limit, setLimit] = useState(STEP);
  const [filters, setFilters] = useState(false);
  const [look, setLook] = useState<PastGame['id'] | null>(null); // the row under the mouse
  const [openId, setOpenId] = useState<PastGame['id'] | null>(null);
  const [gone, setGone] = useState<PastGame | 'all' | null>(null); // what the player asked to delete
  const names = useMemo(() => new Map(data ? games?.map((g) => [g.id, openingOf(data, g.moves)]) : []), [games, data]);

  const all = games ?? [];
  const ofKind = all.filter((g) => kind === 'all' || (kind === 'fav' ? g.fav : kind === 'online' ? g.speed : !g.speed));
  const find = q.trim().toLowerCase();
  const shown = ofKind.filter((g) => (!f.result || outcomeOf(g) === f.result) && (!f.side || g.you === f.side) && (!f.speed || g.speed === f.speed) && (!f.opening || names.get(g.id) === f.opening)
    && (!find || nameOf(g, t).toLowerCase().includes(find) || g.botId.toLowerCase().includes(find) || names.get(g.id)?.toLowerCase().includes(find)));
  if (f.sort === 'old') shown.reverse(); // `games` arrives newest first
  else if (f.sort !== 'new') shown.sort((a, b) => (f.sort === 'strong' ? b.botRating - a.botRating : f.sort === 'long' ? b.moves.length - a.moves.length : (b.acc?.all ?? -1) - (a.acc?.all ?? -1)));
  const tally: Tally = { n: shown.length, won: 0, drew: 0, lost: 0 };
  for (const g of shown) tally[outcomeOf(g)]++;
  const on = Object.entries(f).filter(([k, v]) => v !== OPEN[k as keyof typeof OPEN]).length;
  const speeds = [...new Set(ofKind.flatMap((g) => (g.speed ? [g.speed] : [])))];
  const openings = [...new Set(ofKind.flatMap((g) => names.get(g.id) ?? []))].sort();
  const byDate = f.sort === 'new' || f.sort === 'old';
  const month = (g: PastGame) => showDate(g.at, i18n.language, { month: 'long', year: 'numeric' });
  const beside = all.find((g) => g.id === look) ?? shown[0];
  const opened = all.find((g) => g.id === openId);

  function save(list: PastGame[]) {
    const url = URL.createObjectURL(new Blob([toPgn(list, me.name || t('game.you'), (g) => nameOf(g, t))], { type: 'application/x-chess-pgn' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'shatranj-games.pgn';
    a.click();
    URL.revokeObjectURL(url);
  }
  const remove = () => {
    void (gone === 'all' ? db.games.clear() : typeof gone?.id === 'number' && db.games.delete(gone.id));
    setGone(null);
    setOpenId(null);
  };
  const pick = (k: keyof typeof OPEN, label: string, options: [string, string][]) => (
    <label key={k} className="field"><span className="field-label">{label}</span>
      <select className="input" value={f[k]} onChange={(e) => { setF({ ...f, [k]: e.target.value }); setLimit(STEP); }}>{options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}</select>
    </label>
  );

  return (<>
    <LastBoard line={beside?.moves} flip={beside?.you === 'b'} />
    <section className="stack">
      <TopBack to="/play" title={t('hist.title')}>
        {shown.length > 0 && <button type="button" className="ico-btn" aria-label={t('hist.export')} title={t('hist.export')} onClick={() => save(shown)}><Ico name="download" size={22} /></button>}
      </TopBack>
      {!games ? <Waiting /> : all.length === 0 ? (
        <div className="pg fin" style={{ justifyContent: 'center', alignItems: 'center' }}>
          <img className="sheru-av" src="/art/sheru-avatar.webp" alt="" width="96" height="96" />
          <h2 className="display">{t('hist.none')}</h2>
          <Link className="btn btn-ico" to="/play/game"><Ico name="play" /><span>{t('pl.sheru')}</span></Link>
          <Link className="btn secondary btn-ico" to="/play/friend"><Ico name="invite" /><span>{t('pl.invite')}</span></Link>
        </div>
      ) : (
        <>
          <Segmented<Kind> label={t('hist.filter')} value={kind} onChange={(k) => { setKind(k); setF({ ...f, speed: '', opening: '' }); setLimit(STEP); }}
            options={[{ value: 'all', label: t('hist.all') }, { value: 'online', label: t('hist.online') }, { value: 'bots', label: t('ratings.m.bots') }, { value: 'fav', label: t('hist.starred') }]} />
          <div className="gh-find">
            <input className="input" type="search" value={q} onChange={(e) => { setQ(e.target.value); setLimit(STEP); }} placeholder={t('hist.search')} aria-label={t('hist.search')} />
            <button type="button" className={`btn secondary icon-only${on ? ' on' : ''}`} aria-label={t('hist.filter')} title={t('hist.filter')} onClick={() => setFilters(true)}><Ico name="gear" size={22} />{on > 0 && <span className="count-chip">{on}</span>}</button>
          </div>
          {shown.length > 0 ? <ResultBar tally={tally} counts /> : <p className="muted center">{t('hist.noMatch')}</p>}
          <ul className="g-list gh">
            {shown.slice(0, limit).map((g, i, list) => {
              const o = outcomeOf(g);
              const by = g.rated && g.to !== undefined && g.from !== undefined ? g.to - g.from : null;
              const why = endOf(g);
              return (
                <Fragment key={g.id}>
                  {byDate && (i === 0 || month(g) !== month(list[i - 1])) && <li className="gh-month">{month(g)}</li>}
                  <li>
                    <button type="button" className="g-open" onClick={() => setOpenId(g.id)} onPointerEnter={() => setLook(g.id)} onFocus={() => setLook(g.id)}>
                      <MiniBoard board={finalBoard(g.moves)} flip={g.you === 'b'} />
                      <span className="grow">
                        <strong>{g.fav && <span className="gh-star" role="img" aria-label={t('hist.starred')}>★ </span>}{nameOf(g, t)} {g.botRating > 0 && <span className="muted small num">{g.botRating}</span>}</strong>
                        <span className="small">{names.get(g.id) ?? ' '}</span>
                        <span className="muted small">{[g.tc !== 'none' && tcOf(g, t), why && t(`end.${why}`)].filter(Boolean).join(' · ')}<span className="gh-moves"> · {t('studies.moves', { count: Math.ceil(g.moves.length / 2) })}</span></span>
                      </span>
                      <span className="g-end">
                        <span className={`result-chip ${o}`}>{t(`hist.r.${o}`)}</span>
                        <span className="small num">{by !== null && <b className={by >= 0 ? 'up' : 'down'}>{by >= 0 ? '+' : '−'}{Math.abs(by)}</b>}{g.acc?.all != null && <span title={t('review.accuracy')}> {g.acc.all}%</span>}</span>
                        <span className="muted small">{showDate(g.at, i18n.language, { day: 'numeric', month: 'short' })}</span>
                      </span>
                    </button>
                  </li>
                </Fragment>
              );
            })}
          </ul>
          {shown.length > limit && <button type="button" className="btn secondary" onClick={() => setLimit(limit + STEP)}>{t('common.more')}</button>}
        </>
      )}
      {filters && (
        <Sheet title={t('hist.filter')} onClose={() => setFilters(false)}>
          <div className="gh-filters">
            {pick('result', t('rv.result'), [['', t('hist.all')], ['won', t('hist.won')], ['lost', t('hist.lost')], ['drew', t('hist.drew')]])}
            {pick('side', t('gs.side'), [['', t('hist.all')], ['w', t('hist.white')], ['b', t('hist.black')]])}
            {speeds.length > 0 && pick('speed', t('gs.time'), [['', t('hist.all')], ...speeds.map((s): [string, string] => [s, t(`ratings.m.${s}`)])])}
            {pick('sort', t('hist.sort'), SORTS.map((s) => [s, t(`hist.sort.${s}`)]))}
            {pick('opening', t('gs.opening'), [['', t('hist.all')], ...openings.map((n): [string, string] => [n, n])])}
          </div>
          <button type="button" className="btn" onClick={() => setFilters(false)}>{t('hist.show', { count: shown.length })}</button>
          <div className="row-between">
            <button type="button" className="link-btn small" disabled={!on} onClick={() => setF(OPEN)}>{t('hist.reset')}</button>
            {all.some((g) => !g.speed) && <button type="button" className="link-btn small down" onClick={() => { setFilters(false); setGone('all'); }}>{t('hist.clear')}</button>}
          </div>
        </Sheet>
      )}
      {opened && <GameSheet key={opened.id} game={opened} onClose={() => setOpenId(null)} onSave={() => save([opened])} onDelete={opened.speed ? undefined : () => setGone(opened)} />}
      {gone && <Confirm title={t(gone === 'all' ? 'hist.clearQ' : 'hist.deleteQ')} body={t('hist.gone')} yes={t('studies.delete')} icon="trash" onYes={remove} onNo={() => setGone(null)} />}
    </section>
  </>);
}
