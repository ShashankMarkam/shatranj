import { useCallback, useEffect, useMemo, useState } from 'react';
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
import { GREATS } from '../content/greats';
import { loadGreatText, type GreatText } from '../content/greatsText';
import { gamesOf, has, loadAll, loadShelf, loadShelves, playersOf, type MasterGame as Game, type Shelf } from '../library/library';
import { THEMES, find, modelFirst, namer, shows, sideOf, type Hit, type Theme } from '../library/search';
import { PlayerStyle } from '../library/PlayerStyle';
import { OpeningYears } from '../library/OpeningYears';
import { matchesQuery } from '../openings/filter';
import type { Side } from '../openings/data';
import { nameOf, shortName } from '../library/players';
import { Face, Flag } from '../library/Person';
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
  const which: Which = { shelf: params.get('s'), player: params.get('p'), opening: params.get('o'), fen: params.get('fen') };
  return <div className="desk">{Object.values(which).some(Boolean) ? <GameList key={[...Object.values(which), params.get('q')].join('|')} {...which} /> : <Home />}</div>;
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
  const { data: book } = useOpenings();
  // several move orders share a name: one row is enough, the search is by position
  const lines = find.length > 2 && book ? [...new Map([...book.lineById.values()].filter((l) => matchesQuery(l.name, l.eco, find)).map((l) => [l.name, l])).values()].sort((a, b) => a.name.length - b.name.length).slice(0, 4) : [];
  const needs = tab === 'greats' && !find ? !text : !Array.isArray(shelves);
  const long = Math.max(sets.length, people.length, greats.length);
  return (<>
    <LastBoard fen={beside.end} flip={beside.result === 'b'} />
    <section className="stack lib lib-home">
      <TopBack to="/analyze" title={t('classic.title')}><Link className="icon-btn" to="/train/editor" aria-label={t('lib.position')} title={t('lib.position')}><Ico name="grid" /></Link></TopBack>
      <div className="lib-bar">
        <div className="find">
          <input className="input" type="search" value={q} onChange={(e) => { setQ(e.target.value); setLimit(STEP); }} placeholder={t('lib.search')} aria-label={t('lib.search')} />
          <Pick icon="flip" label={t('lib.sort')} value={orders.some(([v]) => v === sort) ? sort : ''} onChange={(v) => { setSort(v); setLimit(STEP); }} options={orders} />
          {!onPlayers && <Pick icon="filter" label={t('lib.era')} value={era} onChange={(v) => { setEra(v); setLimit(STEP); }} options={ERAS.map((_, i) => [String(i), t(`lib.era${i}`)])} />}
        </div>
        {!find && <Segmented<Tab> swipe label={t('classic.title')} value={tab} onChange={(x) => { setLimit(STEP); setSort(''); setParams(x === 'greats' ? {} : { tab: x }, { replace: true }); }}
          options={[{ value: 'greats', label: t('lib.greats') }, { value: 'titles', label: t('lib.titles') }, { value: 'events', label: t('lib.events') }, { value: 'players', label: t('lib.players') }]} />}
      </div>
      {greats.length > 0 && (
        <ul className="g-list gh">
          {greats.slice(0, limit).map((g) => {
            const best = g.cp.length && scores?.get(g.id);
            return (
              <li key={g.id}><Link className="g-open" to={at({ g: g.id })} onPointerEnter={() => setLook(g.id)} onFocus={() => setLook(g.id)}>
                <MiniBoard board={g.end} flip={g.result === 'b'} />
                <span className="grow"><strong>{text![g.id].title}</strong><span className="muted small">{t('lib.vs', { a: shortName(g.white), b: shortName(g.black) })} · {g.place}, {g.year}</span></span>
                {best ? <span className="count-chip num" title={t('lib.guess')}>{best}%</span> : null}
              </Link></li>
            );
          })}
        </ul>
      )}
      {needs && (shelves === 'none' ? <p className="muted center" role="status">{t('lib.offline')}</p> : <Waiting rows={6} />)}
      {lines.length > 0 && <div className="list-rows card-rows">{lines.map((l) => <Link key={l.id} to={at({ o: l.id })}><MiniBoard board={l.board} flip={book!.famById.get(l.famId)?.side === 'b'} /><strong className="grow">{l.name}</strong><Ico name="fwd" /></Link>)}</div>}
      {people.length > 0 && <div className="list-rows card-rows">{people.slice(0, find ? 8 : limit).map((p) => <Link key={p.name} to={at({ p: p.name })}><span className="face-flag"><Face name={p.name} size={36} /><Flag name={p.name} /></span><strong>{nameOf(p.name)}</strong><span className="count-chip num">{p.n}</span></Link>)}</div>}
      {sets.length > 0 && <div className="list-rows card-rows">{sets.slice(0, limit).map((s) => <ShelfRow key={s.id} s={s} />)}</div>}
      {long > limit && (!find || sets.length > limit || greats.length > limit) && <button type="button" className="btn secondary" onClick={() => setLimit(limit + STEP)}>{t('common.more')}</button>}
      {(find || era !== '0') && !onPlayers && !needs && !greats.length && !sets.length && !people.length && !lines.length && <p className="muted center" role="status">{t('hist.noMatch')}</p>}
    </section>
  </>);
}

const shelfTitle = (s: Shelf, kind: string) => (s.kind === 'cand' ? kind : s.title);
function ShelfRow({ s }: { s: Shelf }) {
  const { t } = useTranslation();
  return <Link to={at({ s: s.id })}><b className="lib-year num">{s.year}</b><strong>{shelfTitle(s, t('lib.kind.cand'))}{s.place && <span className="muted small"> {s.place}</span>}</strong><span className="count-chip num">{s.n}</span></Link>;
}

/** What a game's opening adds to the one the page is about: "English Attack" on the Najdorf page. */
const within = (full: string, page: string): string => (full.startsWith(page) ? full.slice(page.length).replace(/^[:,] /, '') : full.split(': ').at(-1)!).split(',')[0];
/** Ways to narrow a list: one player's own games by colour and result, any list by what the game shows. */
const MINE = ['w', 'b', 'won', 'drawn', 'lost'] as const;
const fits = (g: Game, f: string, me?: Side): boolean => {
  if (!f) return true;
  if (f === 'w' || f === 'b') return me === f;
  if (f === 'drawn') return g.result === 'd';
  if (f === 'won' || f === 'lost') return g.result !== 'd' && (g.result === me) === (f === 'won');
  return shows(g, f as Theme, me);
};
interface Which { shelf: string | null; player: string | null; opening: string | null; fen: string | null }

/** The games of one event, one player or one opening, or every game that had a position. Players and openings have a second tab that sums them up. */
function GameList({ shelf, player, opening, fen: asked }: Which) {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const url = `/analyze/classics?${params}`;
  const shelves = useShelves();
  const { data } = useOpenings();
  const pawns = params.has('pawns'), second = !!(player || opening) && params.get('tab') === 'more';
  const line = opening ? data?.lineById.get(opening) : undefined;
  const fen = asked ?? (line ? `${line.board} ${line.uci.length % 2 ? 'b' : 'w'}` : null);
  const chooser = line && data?.famById.get(line.famId)?.side; // the side the opening belongs to
  const [found, setGames] = useState<Hit[] | 'none' | null>(null);
  const [all, setAll] = useState<Game[] | 'none' | null>(null); // the whole library, once something needs it
  const games = shelves === 'none' || (second && all === 'none') ? 'none' : found;
  const [q, setQ] = useState(params.get('q') ?? '');
  const f = params.get('f') ?? '';
  const [limit, setLimit] = useState(STEP);
  const [sort, setSort] = useState('');
  const [look, setLook] = useState<string | null>(null);
  const set = (x: Record<string, string | undefined>) => { const next = new URLSearchParams(params); for (const [k, v] of Object.entries(x)) { if (v) next.set(k, v); else next.delete(k); } setLimit(STEP); setParams(next, { replace: true }); };
  const name = player && nameOf(player);
  useEffect(() => {
    if (!shelves || shelves === 'none') return;
    let gone = false;
    const show = (x: Hit[] | 'none') => { if (!gone) setGames(x); };
    if (asked || opening) {
      if (fen) loadAll().then((every) => { if (gone) return; setAll(every); const hits = find(every, fen, pawns); show(pawns ? hits : modelFirst(every, hits, chooser)); }, () => show('none'));
    } else (shelf && shelves.some((s) => s.id === shelf) ? loadShelf(shelf) : gamesOf(shelves, name ?? '')).then((g) => show(g.map((game) => ({ game, at: 0 }))), () => show('none'));
    return () => { gone = true; };
  }, [shelves, shelf, name, asked, opening, fen, pawns, chooser]);
  useEffect(() => {
    if (!second || all) return;
    let gone = false;
    loadAll().then((g) => !gone && setAll(g), () => !gone && setAll('none'));
    return () => { gone = true; };
  }, [second, all]);
  const info = Array.isArray(shelves) ? shelves.find((s) => s.id === shelf) : undefined;
  const nameOpening = useMemo(() => data && namer([...data.lineById.values()]), [data]);
  const openingOf = (g: Game) => nameOpening?.(g.moves);
  const family = useCallback((g: Game) => nameOpening?.(g.moves)?.split(':')[0], [nameOpening]);
  const hits = Array.isArray(games) ? games : [];
  const shown = hits.filter(({ game: g }) => fits(g, f, name ? sideOf(g, name) : undefined) && (!q.trim() || has(`${nameOf(g.white)} ${nameOf(g.black)} ${g.year} ${openingOf(g) ?? ''}`, q.trim())));
  if (sort) shown.sort((a, b) => (sort === 'new' ? b.game.year.localeCompare(a.game.year) : a.game.year.localeCompare(b.game.year)));
  const beside = hits.find((h) => h.game.id === look)?.game;
  const title = name ?? (line && (line.variation || line.name)) ?? (asked ? t(pawns ? 'lib.from.pawns' : 'lib.masters') : info ? `${shelfTitle(info, t('lib.kind.cand'))}, ${info.year}` : t('classic.title'));
  const filters: [string, string][] = [['', t('lib.f.all')], ...(name ? MINE.map((x): [string, string] => [x, t(`lib.f.${x}`)]) : []), ...THEMES.map((x): [string, string] => [x, t(`lib.f.${x}`)])];
  const people = useMemo(() => (Array.isArray(shelves) && second && player ? playersOf(shelves).filter((p) => p.n >= 30).map((p) => p.name).sort((a, b) => a.localeCompare(b)) : []), [shelves, second, player]);
  return (<>
    {beside || !fen ? <LastBoard line={(beside ?? shown[0]?.game)?.moves} flip={(beside ?? shown[0]?.game)?.result === 'b'} /> : <LastBoard fen={fen} flip={chooser === 'b'} />}
    <section className="stack lib">
      <TopBack to={line ? `/train/openings/${line.famId}` : '/analyze/classics'} title={title} />
      {games === 'none' ? <p className="muted center" role="status">{t('lib.offlineLib')}</p> : !games || (second && !Array.isArray(all)) ? <Waiting rows={6} /> : (
        <>
          <div className="lib-bar">
            {(player || opening) && <Segmented swipe label={title} value={second ? 'more' : 'games'} onChange={(v) => set({ tab: v === 'more' ? v : undefined })} options={[{ value: 'games', label: t('lib.tab.games') }, { value: 'more', label: t(player ? 'lib.tab.style' : 'lib.tab.years') }]} />}
            {!second && (
              <div className="find">
                <input className="input" type="search" value={q} onChange={(e) => { setQ(e.target.value); setLimit(STEP); }} placeholder={t('hist.search')} aria-label={t('hist.search')} />
                {!shelf && <Pick icon="flip" label={t('lib.sort')} value={sort} onChange={setSort} options={[['', t(player ? 'lib.sortNew' : pawns ? 'lib.sortLong' : 'lib.sortBest')], ...(player ? [] : [['new', t('lib.sortNew')] as [string, string]]), ['old', t('lib.sortOld')]]} />}
                <Pick icon="filter" label={t('lib.filter')} value={filters.some(([v]) => v === f) ? f : ''} onChange={(v) => set({ f: v })} options={filters} />
              </div>
            )}
          </div>
          {second && Array.isArray(all) ? (name
            ? <PlayerStyle name={name} vs={params.get('vs') ?? ''} all={all} opening={family} people={people} onVs={(vs) => set({ vs })} to={(x) => at({ p: name, ...x })} />
            : hits.length > 0 && <OpeningYears all={all} hits={hits} side={chooser ?? 'w'} to={(p) => at({ p, q: (line?.name ?? '').split(':')[0], f: chooser ?? 'w' })} />
          ) : (
            <>
              {(f || q.trim() !== '' || fen) && <p className="lib-count muted small num" role="status">{t('lib.games', { count: shown.length, n: shown.length })}{f && <button type="button" className="seg" onClick={() => set({ f: undefined })}>{t(`lib.f.${f}`)} <Ico name="x" size={14} /></button>}</p>}
              {!shown.length && <p className="muted center">{t('hist.noMatch')}</p>}
              <ul className="g-list gh">
                {shown.slice(0, limit).map(({ game: g, at: ply }) => (
                  <li key={g.id}><Link className="g-open" to={at({ g: g.id, ...(asked && { at: String(ply) }) })} state={{ from: url }} onPointerEnter={() => setLook(g.id)} onFocus={() => setLook(g.id)}>
                    <MiniBoard board={finalBoard(g.moves)} flip={g.result === 'b'} />
                    <span className="grow"><strong>{t('lib.vs', { a: shortName(g.white), b: shortName(g.black) })}</strong>
                      <span className="muted small">{[shelf ? g.round && t('lib.round', { n: g.round }) : g.year, line ? within(openingOf(g) ?? '', line.name) : family(g), t('studies.moves', { count: Math.ceil(g.moves.length / 2) })].filter(Boolean).join(' · ')}</span></span>
                    <b className="num lib-res">{t(`lib.r.${g.result}`)}</b>
                  </Link></li>
                ))}
              </ul>
              {shown.length > limit && <button type="button" className="btn secondary" onClick={() => setLimit(limit + STEP)}>{t('common.more')}</button>}
            </>
          )}
        </>
      )}
    </section>
  </>);
}
