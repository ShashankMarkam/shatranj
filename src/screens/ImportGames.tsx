import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Ico } from '../ui/Ico';
import { TopBack } from '../ui/TopBack';
import { Segmented } from '../ui/Segmented';
import { Empty } from '../ui/Empty';
import { ALL_GAMES, GAME_TYPES, SORTS, fetchGames, parseGames, pickGames, typeOf, validUser, type ImportedGame, type Pick, type Site } from '../games/importer';
import { setLastGame } from '../engine/lastGame';
import { readImported, type Reading } from '../coach/scan';
import { isMine, removeName, saveName, savedNames, setMine } from '../games/savedNames';

const PAGE = 50;
const SITES = { lichess: 'Lichess', chesscom: 'Chess.com', pgn: 'PGN' } as const;
/** What you had picked, kept with the list. */
let keptPick: Pick = ALL_GAMES;
/** The last search, so coming back from a review does not fetch a whole history again. In memory only.
 *  `games` stays null until every month is in: a half-read list is read again, never shown as the whole. */
let kept: { site: Site; name: string; games: ImportedGame[] | null } | null = null;

/** Bring in games from Chess.com, Lichess or a PGN file and review them here. The games live in this tab; only usernames are remembered. */
export default function ImportGames() {
  const { t } = useTranslation();
  const go = useNavigate();
  const [site, setSite] = useState<Site>(kept?.site ?? 'lichess');
  const [name, setName] = useState(kept?.name ?? '');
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
  // left while games were still coming in: carry on looking
  useEffect(() => {
    if (!kept || kept.games) return;
    const id = setTimeout(() => void run());
    return () => clearTimeout(id);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const open = (g: ImportedGame) => {
    const you = g.you ?? 'w';
    const opp = you === 'w' ? g.blackElo : g.whiteElo;
    setLastGame({ moves: g.moves, you, botId: 'import', botRating: opp ?? 0, result: g.result, opponent: you === 'w' ? g.black : g.white, player: you === 'w' ? g.white : g.black });
    go('/play/review');
  };
  const label = (g: ImportedGame) => {
    const you = g.you ?? 'w';
    const opp = you === 'w' ? g.black : g.white;
    const res = g.result === '*' ? t('gimport.unfinished') : g.result === '1/2-1/2' ? t('gimport.drew') : (g.result === '1-0') === (you === 'w') ? t('gimport.won') : t('gimport.lost');
    return { opp, res };
  };
  return (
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
              <button type="button" className="ico-btn" aria-label={t('gimport.forget', { name: x })} title={t('gimport.forget', { name: x })} onClick={() => { removeName(site, x); setForgot((n) => n + 1); }}><Ico name="trash" size={20} /></button>
            </div>
          ))}
        </div>
      )}
        </>
      )}
      {error && <p className="status bad" role="alert">{error}</p>}
      {games && games.length === 0 && !busy && !error && <Empty pose="thoughtful"><p>{t('gimport.none')}</p></Empty>}
      {games && games.length > 0 && (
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
          {games.some((g) => g.you) && (reading === 'done' ? <Link className="btn btn-ico" to="/analyze/mistakes"><Ico name="bulb" /><span>{t('coach.see')}</span></Link>
            : whose === 'other' ? <p className="muted small" role="status">{t('coach.onlyMine')}</p>
            : whose === 'ask' ? (
              <div className="field" role="group" aria-label={t('coach.isMe', { name: name.trim() })}>
                <span className="field-label">{t('coach.isMe', { name: name.trim() })}</span>
                <div className="grid2"><button type="button" className="btn" onClick={itsMe}>{t('coach.yesMe')}</button><button type="button" className="btn secondary" onClick={() => setWhose('other')}>{t('coach.notMe')}</button></div>
              </div>
            )
            : <button type="button" className="btn btn-ico" disabled={!!reading} onClick={askThenStudy}><Ico name="bulb" /><span>{reading ? t('coach.reading', { n: reading.done + 1, of: reading.of }) : t('coach.study')}</span></button>)}
          <div className="imp-pick">
            <input className="input" type="search" value={pick.q} onChange={(e) => choose({ q: e.target.value })} placeholder={t('gimport.search')} aria-label={t('gimport.search')} />
            <select className="input" value={pick.type} onChange={(e) => choose({ type: e.target.value as Pick['type'] })} aria-label={t('gimport.allTypes')}>
              <option value="">{t('gimport.allTypes')}</option>
              {GAME_TYPES.filter((x) => games.some((g) => typeOf(g, site) === x)).map((x) => <option key={x} value={x}>{t(`mk.speed.${x}`)}</option>)}
            </select>
            <select className="input" value={pick.result} onChange={(e) => choose({ result: e.target.value as Pick['result'] })} aria-label={t('gimport.allResults')}>
              <option value="">{t('gimport.allResults')}</option>
              {(['won', 'lost', 'drew'] as const).map((x) => <option key={x} value={x}>{t(`gimport.${x}`)}</option>)}
            </select>
            <select className="input" value={pick.side} onChange={(e) => choose({ side: e.target.value as Pick['side'] })} aria-label={t('gimport.allColours')}>
              <option value="">{t('gimport.allColours')}</option>
              <option value="w">{t('gimport.asWhite')}</option>
              <option value="b">{t('gimport.asBlack')}</option>
            </select>
            <select className="input" value={pick.sort} onChange={(e) => choose({ sort: e.target.value as Pick['sort'] })} aria-label={t('gimport.newest')}>
              {SORTS.map((x) => <option key={x} value={x}>{t(`gimport.${x}`)}</option>)}
            </select>
          </div>
          <p className="eyebrow" role="status">{t('gimport.found', { count: found.length })}{busy ? ` · ${t('gimport.loading')}` : ''}</p>
          {!found.length && <p className="muted">{t('gimport.nomatch')}</p>}
          <div className="panel">
            {found.slice(0, shown).map((g) => {
              const { opp, res } = label(g);
              const type = typeOf(g, site);
              return (
                <button key={g.id} type="button" className="panel-row row-btn" onClick={() => open(g)}>
                  <span className="grow"><strong>{t('gimport.vs', { name: opp })}</strong><span className="muted small block">{res}{type ? ` · ${t(`mk.speed.${type}`)}` : ''} · {t('gimport.moves', { count: g.turns })}{g.date ? ` · ${g.date}` : ''}</span></span>
                  <span aria-hidden="true">›</span>
                </button>
              );
            })}
          </div>
          {found.length > shown && <button type="button" className="btn secondary" onClick={() => setShown(shown + PAGE)}>{t('gimport.more')}</button>}
        </>
      )}
      <p className="muted small">{t('gimport.privacy')}</p>
      {!folded && <div className="pg-foot"><button type="button" className={`btn btn-ico${games?.length ? ' secondary' : ''}`} disabled={!ready || busy} onClick={() => void run()}><Ico name="download" /><span>{busy ? t('gimport.loading') : t('gimport.go')}</span></button></div>}
    </div>
  );
}
