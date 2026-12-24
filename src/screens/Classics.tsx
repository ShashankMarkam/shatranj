import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../progress/db';
import { TopBack } from '../ui/TopBack';
import { Segmented } from '../ui/Segmented';
import { Waiting } from '../ui/Waiting';
import { LastBoard } from '../ui/PuzzleSays';
import { MiniBoard } from '../openings/MiniBoard';
import { useOpenings } from '../openings/useOpenings';
import { finalBoard } from '../games/store';
import { openingOf } from '../games/past';
import { GREATS } from '../content/greats';
import { loadGreatText, type GreatText } from '../content/greatsText';
import { gamesOf, has, loadShelf, loadShelves, playersOf, type MasterGame as Game, type Shelf } from '../library/library';
import { nameOf } from '../library/players';
import { Face, Flag } from '../library/Person';
import { Scribble } from '../ui/Scribble';
import { Ico, type IcoName } from '../ui/Ico';
import MasterGame from './MasterGame';

type Tab = 'greats' | 'titles' | 'events' | 'players';
const STEP = 20;
/** Year ranges for the filter; 0 is every year. */
const ERAS = [[0, 9999], [0, 1899], [1900, 1949], [1950, 1999], [2000, 9999]] as const;

/** A square button that opens the phone's own list: an invisible select over an icon. */
function Pick({ icon, label, value, onChange, options }: { icon: IcoName; label: string; value: string; onChange: (v: string) => void; options: [string, string][] }) {
  return (
    <span className={`lib-pick${value === options[0][0] ? '' : ' on'}`}>
      <Ico name={icon} />
      <select aria-label={label} title={label} value={value} onChange={(e) => onChange(e.target.value)}>{options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}</select>
    </span>
  );
}
const at = (x: Record<string, string>) => `/analyze/classics?${new URLSearchParams(x)}`;

/** The game library: famous games with their stories, every world championship, great tournaments, and each player's games. */
export default function Classics() {
  const [params] = useSearchParams();
  const g = params.get('g');
  if (g) return <MasterGame key={g} id={g} />;
  const shelf = params.get('s'), player = params.get('p');
  return <div className="desk">{shelf || player ? <GameList key={shelf ?? player} shelf={shelf} player={player} /> : <Home />}</div>;
}

function useShelves() {
  const [shelves, setShelves] = useState<Shelf[] | 'none' | null>(null);
  useEffect(() => {
    let gone = false;
    loadShelves().then((s) => !gone && setShelves(s), () => !gone && setShelves('none'));
    return () => { gone = true; };
  }, []);
  return shelves;
}

function Home() {
  const { t, i18n } = useTranslation();
  const [params, setParams] = useSearchParams();
  const tab = (['greats', 'titles', 'events', 'players'] as Tab[]).find((x) => x === params.get('tab')) ?? 'greats';
  const [q, setQ] = useState('');
  const [limit, setLimit] = useState(STEP);
  const [sort, setSort] = useState('');
  const [era, setEra] = useState('0');
  const [text, setText] = useState<Record<string, GreatText> | null>(null);
  const [look, setLook] = useState(GREATS[0].id);
  const shelves = useShelves();
  const scores = useLiveQuery(async () => new Map((await db.meta.where('key').startsWith('guess:').toArray()).map((r) => [r.key.slice(6), Number(r.value)])), []);
  useEffect(() => { void loadGreatText(i18n.language).then(setText); }, [i18n.language]);
  const beside = GREATS.find((g) => g.id === look)!;

  const find = q.trim();
  const list = Array.isArray(shelves) ? shelves : [];
  // typing looks everywhere at once; otherwise one tab at a time
  const [from, to] = ERAS[Number(era)];
  const inEra = (year: number) => year >= from && year <= to;
  // the usual order is oldest first for the great games, newest first for events; '-' turns it round
  const byYear = <T extends { year: number }>(rows: T[], newest: boolean, title: (x: T) => string) =>
    [...rows].sort((a, b) => (sort === 'az' ? title(a).localeCompare(title(b)) : (newest !== (sort === '-') ? b.year - a.year : a.year - b.year)));
  const greats = text && (find || tab === 'greats') ? byYear(GREATS.filter((g) => inEra(g.year) && (!find || has(`${text[g.id].title} ${g.white} ${g.black} ${g.year} ${g.place}`, find))), false, (g) => text[g.id].title) : [];
  const sets = find || tab === 'titles' || tab === 'events' ? byYear(list.filter((s) => inEra(s.year) && (find ? has(`${s.title} ${s.year} ${s.place} ${t(`lib.kind.${s.kind}`)}`, find) : (s.kind === 'title') === (tab === 'titles'))), true, (s) => s.title) : [];
  const found = find || tab === 'players' ? playersOf(list, find) : [];
  const people = sort === 'az' ? [...found].sort((a, b) => nameOf(a.name).localeCompare(nameOf(b.name))) : found;
  const onPlayers = tab === 'players' && !find;
  const orders: [string, string][] = onPlayers ? [['', t('lib.sortMost')], ['az', t('lib.sortAz')]]
    : [['', t(tab === 'greats' ? 'lib.sortOld' : 'lib.sortNew')], ['-', t(tab === 'greats' ? 'lib.sortNew' : 'lib.sortOld')], ['az', t('lib.sortAz')]];
  const needs = tab === 'greats' && !find ? !text : !Array.isArray(shelves);
  const long = Math.max(sets.length, people.length);
  return (<>
    <LastBoard fen={beside.end} flip={beside.result === 'b'} />
    <section className="stack lib lib-home">
      <TopBack to="/analyze" title={<span>{t('classic.title')}<Scribble /></span>} />
      <div className="lib-bar">
        <div className="lib-find">
          <input className="input" type="search" value={q} onChange={(e) => { setQ(e.target.value); setLimit(STEP); }} placeholder={t('lib.search')} aria-label={t('lib.search')} />
          <Pick icon="flip" label={t('lib.sort')} value={orders.some(([v]) => v === sort) ? sort : ''} onChange={(v) => { setSort(v); setLimit(STEP); }} options={orders} />
          {!onPlayers && <Pick icon="filter" label={t('lib.era')} value={era} onChange={(v) => { setEra(v); setLimit(STEP); }} options={ERAS.map((_, i) => [String(i), t(`lib.era${i}`)])} />}
        </div>
        {!find && <Segmented<Tab> label={t('classic.title')} value={tab} onChange={(x) => { setLimit(STEP); setSort(''); setParams(x === 'greats' ? {} : { tab: x }, { replace: true }); }}
          options={[{ value: 'greats', label: t('lib.greats') }, { value: 'titles', label: t('lib.titles') }, { value: 'events', label: t('lib.events') }, { value: 'players', label: t('lib.players') }]} />}
      </div>
      {greats.length > 0 && (
        <ul className="g-list gh">
          {greats.map((g) => {
            const best = g.cp.length && scores?.get(g.id);
            return (
              <li key={g.id}><Link className="g-open" to={at({ g: g.id })} onPointerEnter={() => setLook(g.id)} onFocus={() => setLook(g.id)}>
                <MiniBoard board={g.end} flip={g.result === 'b'} />
                <span className="grow"><strong>{text![g.id].title}</strong><span className="small">{t('lib.vs', { a: nameOf(g.white), b: nameOf(g.black) })}</span><span className="muted small">{g.place}, {g.year}</span></span>
                {best ? <span className="count-chip num" title={t('lib.guess')}>{best}%</span> : null}
              </Link></li>
            );
          })}
        </ul>
      )}
      {needs && (shelves === 'none' ? <p className="muted center" role="status">{t('lib.offline')}</p> : <Waiting rows={6} />)}
      {people.length > 0 && <div className="list-rows card-rows">{people.slice(0, find ? 8 : limit).map((p) => <Link key={p.name} to={at({ p: p.name })}><span className="face-flag"><Face name={p.name} size={36} /><Flag name={p.name} /></span><strong>{nameOf(p.name)}</strong><span className="count-chip num">{p.n}</span></Link>)}</div>}
      {sets.length > 0 && <div className="list-rows card-rows">{sets.slice(0, limit).map((s) => <ShelfRow key={s.id} s={s} />)}</div>}
      {long > limit && (!find || sets.length > limit) && <button type="button" className="btn secondary" onClick={() => setLimit(limit + STEP)}>{t('common.more')}</button>}
      {(find || era !== '0') && !onPlayers && !needs && !greats.length && !sets.length && !people.length && <p className="muted center" role="status">{t('hist.noMatch')}</p>}
    </section>
  </>);
}

const shelfTitle = (s: Shelf, kind: string) => (s.kind === 'cand' ? kind : s.title);
function ShelfRow({ s }: { s: Shelf }) {
  const { t } = useTranslation();
  return <Link to={at({ s: s.id })}><b className="lib-year num">{s.year}</b><strong>{shelfTitle(s, t('lib.kind.cand'))}{s.place && <span className="muted small"> {s.place}</span>}</strong><span className="count-chip num">{s.n}</span></Link>;
}

/** The games of one event, or of one player. */
function GameList({ shelf, player }: { shelf: string | null; player: string | null }) {
  const { t } = useTranslation();
  const shelves = useShelves();
  const { data } = useOpenings();
  const [found, setGames] = useState<Game[] | 'none' | null>(null);
  const games = shelves === 'none' ? shelves : found;
  const [q, setQ] = useState('');
  const [limit, setLimit] = useState(STEP);
  const [look, setLook] = useState<string | null>(null);
  useEffect(() => {
    if (!shelves || shelves === 'none') return;
    let gone = false;
    (shelf && shelves.some((s) => s.id === shelf) ? loadShelf(shelf) : gamesOf(shelves, nameOf(player ?? ''))).then((g) => !gone && setGames(g), () => !gone && setGames('none'));
    return () => { gone = true; };
  }, [shelves, shelf, player]);
  const info = Array.isArray(shelves) ? shelves.find((s) => s.id === shelf) : undefined;
  const all = Array.isArray(games) ? games : [];
  const names = useMemo(() => new Map(data && Array.isArray(games) ? games.map((g) => [g.id, openingOf(data, g.moves)]) : []), [games, data]);
  const shown = all.filter((g) => !q.trim() || has(`${g.white} ${g.black} ${g.year} ${names.get(g.id) ?? ''}`, q.trim()));
  const beside = all.find((g) => g.id === look) ?? shown[0];
  const title = player ?? (info ? `${shelfTitle(info, t('lib.kind.cand'))}, ${info.year}` : t('classic.title'));
  return (<>
    <LastBoard line={beside?.moves} flip={beside?.result === 'b'} />
    <section className="stack lib">
      <TopBack to="/analyze/classics" title={title} />
      {games === 'none' ? <p className="muted center" role="status">{t('lib.offline')}</p> : !games ? <Waiting rows={6} /> : (
        <>
          <div className="lib-bar"><input className="input" type="search" value={q} onChange={(e) => { setQ(e.target.value); setLimit(STEP); }} placeholder={t('hist.search')} aria-label={t('hist.search')} /></div>
          {!shown.length && <p className="muted center" role="status">{t('hist.noMatch')}</p>}
          <ul className="g-list gh">
            {shown.slice(0, limit).map((g) => (
              <li key={g.id}><Link className="g-open" to={at({ g: g.id })} onPointerEnter={() => setLook(g.id)} onFocus={() => setLook(g.id)}>
                <MiniBoard board={finalBoard(g.moves)} flip={g.result === 'b'} />
                <span className="grow"><strong>{t('lib.vs', { a: nameOf(g.white), b: nameOf(g.black) })}</strong><span className="small">{names.get(g.id) ?? ' '}</span>
                  <span className="muted small">{[player && g.year, g.round && t('lib.round', { n: g.round }), t('studies.moves', { count: Math.ceil(g.moves.length / 2) })].filter(Boolean).join(' · ')}</span></span>
                <b className="num lib-res">{t(`lib.r.${g.result}`)}</b>
              </Link></li>
            ))}
          </ul>
          {shown.length > limit && <button type="button" className="btn secondary" onClick={() => setLimit(limit + STEP)}>{t('common.more')}</button>}
        </>
      )}
    </section>
  </>);
}
