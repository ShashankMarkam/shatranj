import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Ico } from '../ui/Ico';
import { TopBack } from '../ui/TopBack';
import { Segmented } from '../ui/Segmented';
import { Empty } from '../ui/Empty';
import { Sheet } from '../ui/Sheet';
import { ResultBar } from '../ui/Results';
import { LastBoard } from '../ui/PuzzleSays';
import { MiniBoard } from '../openings/MiniBoard';
import { useOpenings } from '../openings/useOpenings';
import { namer } from '../library/search';
import { finalBoard } from '../games/store';
import { showDate } from '../progress/dates';
import { ALL_GAMES, GAME_TYPES, SORTS, fetchGames, parseGames, pickGames, typeOf, validUser, type ImportedGame, type Pick, type Site } from '../games/importer';
import { setLastGame } from '../engine/lastGame';
import { readImported, type Reading } from '../coach/scan';
import { isMine, myAccount, removeName, saveName, savedNames, setMine } from '../games/savedNames';
import { forgetGames } from '../games/importStore';

const PAGE = 20;
/** The last position. Reading the moves takes a moment, so it is done once per game. */
const Thumb = memo(function Thumb({ game }: { game: ImportedGame }) { return <MiniBoard board={finalBoard(game.moves)} flip={game.you === 'b'} />; });
const outcome = (g: ImportedGame) => (g.result === '*' ? undefined : g.result === '1/2-1/2' ? 'drew' : (g.result === '1-0') === ((g.you ?? 'w') === 'w') ? 'won' : 'lost');
const SITES = { lichess: 'Lichess', chesscom: 'Chess.com', pgn: 'PGN' } as const;
/** What you had picked, kept with the list. */
let keptPick: Pick = ALL_GAMES;
/** The last search, so coming back from a review does not fetch a whole history again. In memory only.
 *  `games` stays null until every month is in: a half-read list is read again, never shown as the whole. */
let kept: { site: Site; name: string; games: ImportedGame[] | null } | null = null;

/** Bring in games from Chess.com, Lichess or a PGN file and review them here. Your own account's games open by themselves. */
export default function ImportGames() {
  const { t, i18n } = useTranslation();
  const go = useNavigate();
  const { data: book } = useOpenings();
  const openingOf = useMemo(() => book && namer([...book.lineById.values()]), [book]);
  const [filters, setFilters] = useState(false);
  const [look, setLook] = useState(''); // the game shown on the board beside the list
  const [first] = useState(() => { const me = myAccount(); return kept ?? (me && { ...me, games: null }); });
  const [site, setSite] = useState<Site>(first?.site ?? 'lichess');
  const [name, setName] = useState(first?.name ?? '');
  const [pgn, setPgn] = useState('');
  const [games, setGames] = useState<ImportedGame[] | null>(kept?.games ?? null);
  const [shown, setShown] = useState(PAGE);
  const [pick, setPick] = useState(keptPick);
  const [, setForgot] = useState(0); // a saved name was removed: draw the list again
  const [editing, setEditing] = useState(false); // the search form, opened again over a found list
  const choose = (p: Partial<Pick>) => { keptPick = { ...pick, ...p }; setPick(keptPick); setShown(PAGE); };
  const fetching = useRef<AbortController | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [reading, setReading] = useState<Reading | 'done' | null>(null); // Sheru learning from these games
  const stop = useRef<(() => void) | null>(null);
  useEffect(() => () => { stop.current?.(); fetching.current?.abort(); }, []);
  const [whose, setWhose] = useState<'' | 'ask' | 'other'>(''); // before studying: is this your own account?
  const study = () => { setWhose(''); stop.current?.(); setReading({ done: 0, of: found.length }); stop.current = readImported(found, site, (r) => setReading(r ?? 'done')); };

  // a pasted file does not say which player is you: offer the names in it, most frequent first
  const names = site === 'pgn' && games && !games.some((g) => g.you)
    ? [...games.flatMap((g) => [g.white, g.black]).reduce((n, x) => n.set(x, (n.get(x) ?? 0) + 1), new Map<string, number>())].filter(([x]) => x !== '?').sort((a, b) => b[1] - a[1]).slice(0, 4).map(([x]) => x)
    : [];
  const iAm = (who: string) => setGames(parseGames(pgn, who));
  const iPlayed = (side: 'w' | 'b') => setGames(games!.map((g) => ({ ...g, you: side })));
  /** Another player's mistakes must never become yours. A pasted file already asks which player you are. */
  const askThenStudy = () => { if (site === 'pgn' || isMine(site, name)) study(); else setWhose('ask'); };
  const itsMe = () => { if (site !== 'pgn') setMine(site, name); study(); };
  /** What was being read, or had been read, belongs to the games just cleared. */
  const forget = () => { stop.current?.(); setWhose(''); setReading(null); fetching.current?.abort(); kept = null; setBusy(false); setShown(PAGE); };
  const found = games ? pickGames(games, site, pick) : [];
  const folded = !!games?.length && !editing;
  const ready = site === 'pgn' ? pgn.trim().length > 0 : validUser(name);
  const run = async (user = name) => {
    forget();
    setEditing(false);
    setBusy(true);
    setError('');
    setGames(null);
    const mine = (fetching.current = new AbortController());
    const show = (found: ImportedGame[]) => {
      if (mine.signal.aborted) return;
      setGames(found);
    };
    if (site !== 'pgn') kept = { site, name: user, games: null };
    try {
      const found = site === 'pgn' ? parseGames(pgn) : await fetchGames(site, user, show, mine.signal);
      if (site !== 'pgn' && !mine.signal.aborted) saveName(site, user);
      show(found);
      if (!mine.signal.aborted && site !== 'pgn') kept = { site, name: user, games: found };
    } catch (e) {
      if (mine.signal.aborted) return;
      const why = e instanceof Error ? e.message : '';
      if (why === 'partial' && site !== 'pgn') saveName(site, user);
      setError(t(why === 'notfound' ? 'gimport.notfound' : why === 'partial' ? 'gimport.partial' : 'gimport.network'));
    } finally {
      if (!mine.signal.aborted) setBusy(false);
    }
  };
  // your own account, or a list you left while games were still coming in
  useEffect(() => {
    if (!first || first.games) return;
    const id = setTimeout(() => void run());
    return () => clearTimeout(id);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const open = (g: ImportedGame) => {
    const you = g.you ?? 'w';
    const opp = you === 'w' ? g.blackElo : g.whiteElo;
    setLastGame({ moves: g.moves, you, botId: 'import', botRating: opp ?? 0, result: g.result, opponent: you === 'w' ? g.black : g.white, player: you === 'w' ? g.white : g.black });
    go('/play/review');
  };
  const on = Number(!!pick.type) + Number(!!pick.result) + Number(!!pick.side) + Number(pick.sort !== 'newest');
  const tally = { n: found.length, won: 0, drew: 0, lost: 0 };
  for (const g of found) { const o = outcome(g); if (o) tally[o]++; }
  const select = (k: Exclude<keyof Pick, 'q'>, label: string, options: [string, string][]) => (
    <label key={k} className="field"><span className="field-label">{label}</span>
      <select className="input" value={pick[k]} onChange={(e) => choose({ [k]: e.target.value })}>{options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}</select>
    </label>
  );
  const beside = found.find((g) => g.id === look) ?? found[0];
  return (<>
    <LastBoard line={beside?.moves} flip={beside?.you === 'b'} />
    <div className="pg">
      <TopBack to="/analyze" title={t('gimport.title')} />
      {folded ? (
        <div className="imp-who">
          <span className="grow"><strong>{site === 'pgn' ? 'PGN' : name.trim()}</strong>{site !== 'pgn' && <span className="muted small block">{SITES[site]}</span>}</span>
          <button type="button" className="seg" onClick={() => setEditing(true)}>{t('gimport.change')}</button>
        </div>
      ) : (
        <>
      <div className="field"><span className="field-label">{t('gimport.from')}</span><Segmented label={t('gimport.from')} value={site} onChange={(s) => { setSite(s); setGames(null); setError(''); forget(); }} options={[{ value: 'lichess', label: 'Lichess' }, { value: 'chesscom', label: 'Chess.com' }, { value: 'pgn', label: 'PGN' }]} /></div>
      {site === 'pgn' ? (
        <textarea className="input" rows={4} value={pgn} onChange={(e) => setPgn(e.target.value)} placeholder={t('gimport.pgn')} aria-label={t('gimport.pgn')} />
      ) : (
        <label className="field">
          <span className="field-label">{t('gimport.username')}</span>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && ready && !busy) void run(); }} enterKeyHint="search" autoCapitalize="off" autoCorrect="off" spellCheck={false} aria-invalid={!!name && !validUser(name)} />
        </label>
      )}
      {site !== 'pgn' && savedNames(site).length > 0 && (
        <div className="panel imp-saved">
          {savedNames(site).map((x) => (
            <div key={x} className="panel-row">
              <button type="button" className="imp-name grow" disabled={busy} onClick={() => { setName(x); void run(x); }}>{x}</button>
              <button type="button" className="ico-btn" aria-label={t('gimport.forget', { name: x })} title={t('gimport.forget', { name: x })} onClick={() => { removeName(site, x); void forgetGames(site, x); setForgot((n) => n + 1); }}><Ico name="trash" size={20} /></button>
            </div>
          ))}
        </div>
      )}
        </>
      )}
      {error && <div className="imp-err"><p className="status bad" role="alert">{error}</p>{error !== t('gimport.notfound') && <button type="button" className="seg" onClick={() => void run()}>{t('train.retry')}</button>}</div>}
      {games && games.length === 0 && !busy && !error && <Empty><p>{t('gimport.none')}</p></Empty>}
      {games && games.length > 0 && !editing && (
        <>
          {!games.some((g) => g.you) && (
            <div className="field">
              <span className="field-label">{t('gimport.who')}</span>
              <div className="mk-chips">
                {names.length
                  ? names.map((x) => <button key={x} type="button" className="seg" onClick={() => iAm(x)}>{x}</button>)
                  : (['w', 'b'] as const).map((s) => <button key={s} type="button" className="seg" onClick={() => iPlayed(s)}>{t(s === 'w' ? 'game.white' : 'game.black')}</button>)}
              </div>
            </div>
          )}
          <div className="gh-find">
            <input className="input" type="search" value={pick.q} onChange={(e) => choose({ q: e.target.value })} placeholder={t('gimport.search')} aria-label={t('gimport.search')} />
            <button type="button" className={`btn secondary icon-only${on ? ' on' : ''}`} aria-label={t('hist.filter')} title={t('hist.filter')} onClick={() => setFilters(true)}><Ico name="gear" size={22} />{on > 0 && <span className="count-chip">{on}</span>}</button>
          </div>
          {found.length > 0 ? <ResultBar tally={tally} counts /> : <p className="muted center">{t('gimport.nomatch')}</p>}
          {busy && <p className="muted small" role="status">{t('gimport.found', { count: games.length })} · {t('gimport.loading')}</p>}
          <ul className="g-list gh">
            {found.slice(0, shown).map((g) => {
              const you = g.you ?? 'w', type = typeOf(g, site), res = outcome(g);
              return (
                <li key={g.id}>
                  <button type="button" className="g-open" onClick={() => open(g)} onPointerEnter={() => setLook(g.id)} onFocus={() => setLook(g.id)}>
                    <Thumb game={g} />
                    <span className="grow">
                      <strong>{you === 'w' ? g.black : g.white} <span className="muted small num">{(you === 'w' ? g.blackElo : g.whiteElo) ?? ''}</span></strong>
                      <span className="small">{(openingOf && openingOf(g.moves)?.split(':')[0]) || '\u00a0'}</span>
                      <span className="muted small">{[type && t(`mk.speed.${type}`), t('gimport.moves', { count: g.turns })].filter(Boolean).join(' · ')}</span>
                    </span>
                    <span className="g-end">
                      {res && <span className={`result-chip ${res}`}>{t(`hist.r.${res}`)}</span>}
                      <span className="muted small">{g.date && showDate(g.date, i18n.language, { day: 'numeric', month: 'short', ...(g.date.slice(0, 4) !== String(new Date().getFullYear()) && { year: 'numeric' }) })}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          {found.length > shown && <button type="button" className="btn secondary" onClick={() => setShown(shown + PAGE)}>{t('common.more')}</button>}
        </>
      )}
      {filters && games && (
        <Sheet title={t('hist.filter')} onClose={() => setFilters(false)}>
          <div className="gh-filters">
            {select('result', t('rv.result'), [['', t('hist.all')], ...(['won', 'lost', 'drew'] as const).map((x): [string, string] => [x, t(`gimport.${x}`)])])}
            {select('side', t('gs.side'), [['', t('hist.all')], ['w', t('hist.white')], ['b', t('hist.black')]])}
            {select('type', t('gs.time'), [['', t('hist.all')], ...GAME_TYPES.filter((x) => games.some((g) => typeOf(g, site) === x)).map((x): [string, string] => [x, t(`mk.speed.${x}`)])])}
            {select('sort', t('hist.sort'), SORTS.map((x): [string, string] => [x, t(`gimport.${x}`)]))}
          </div>
          <button type="button" className="btn" onClick={() => setFilters(false)}>{t('hist.show', { count: found.length })}</button>
          <button type="button" className="link-btn small" disabled={!on} onClick={() => choose({ ...ALL_GAMES, q: pick.q })}>{t('hist.reset')}</button>
        </Sheet>
      )}
      {!folded && <p className="muted small">{t('gimport.privacy')}</p>}
      {folded && games.some((g) => g.you) && <div className="pg-foot">{reading === 'done' ? <Link className="btn btn-ico" to="/analyze/mistakes"><Ico name="bulb" /><span>{t('coach.see')}</span></Link>
            : whose === 'other' ? <p className="muted small" role="status">{t('coach.onlyMine')}</p>
            : whose === 'ask' ? (
              <div className="field" role="group" aria-label={t('coach.isMe', { name: name.trim() })}>
                <span className="field-label">{t('coach.isMe', { name: name.trim() })}</span>
                <div className="grid2"><button type="button" className="btn" onClick={itsMe}>{t('coach.yesMe')}</button><button type="button" className="btn secondary" onClick={() => setWhose('other')}>{t('coach.notMe')}</button></div>
              </div>
            )
            : <button type="button" className="btn btn-ico" disabled={!!reading} onClick={askThenStudy}><Ico name="bulb" /><span>{reading ? t('coach.reading', { n: reading.done + 1, of: reading.of }) : t('coach.study')}</span></button>}</div>}
      {!folded && <div className="pg-foot"><button type="button" className={`btn btn-ico${games?.length ? ' secondary' : ''}`} disabled={!ready || busy} onClick={() => void run()}><Ico name="download" /><span>{busy ? t('gimport.loading') : t('gimport.go')}</span></button></div>}
    </div>
  </>);
}
