import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Ico } from '../ui/Ico';
import { TopBack } from '../ui/TopBack';
import { Segmented } from '../ui/Segmented';
import { Empty } from '../ui/Empty';
import { fetchGames, parseGames, validUser, type ImportedGame, type Site } from '../games/importer';
import { setLastGame } from '../engine/lastGame';
import { readImported, type Reading } from '../coach/scan';

const PAGE = 50;
/** The last search, so coming back from a review does not fetch a whole history again. In memory only.
 *  `games` stays null until every month is in: a half-read list is read again, never shown as the whole. */
let kept: { site: Site; name: string; games: ImportedGame[] | null } | null = null;

/** Bring in games from Chess.com, Lichess or a PGN file and review them here. Nothing is stored: games live in this tab. */
export default function ImportGames() {
  const { t } = useTranslation();
  const go = useNavigate();
  const [site, setSite] = useState<Site>(kept?.site ?? 'lichess');
  const [name, setName] = useState(kept?.name ?? '');
  const [pgn, setPgn] = useState('');
  const [games, setGames] = useState<ImportedGame[] | null>(kept?.games ?? null);
  const [shown, setShown] = useState(PAGE);
  const fetching = useRef<AbortController | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [reading, setReading] = useState<Reading | 'done' | null>(null); // Sheru learning from these games
  const stop = useRef<(() => void) | null>(null);
  useEffect(() => () => { stop.current?.(); fetching.current?.abort(); }, []);
  const study = () => { stop.current?.(); setReading({ done: 0, of: games!.length }); stop.current = readImported(games!, site, (r) => setReading(r ?? 'done')); };

  // a pasted file does not say which player is you: offer the names in it, most frequent first
  const names = site === 'pgn' && games && !games.some((g) => g.you)
    ? [...games.flatMap((g) => [g.white, g.black]).reduce((n, x) => n.set(x, (n.get(x) ?? 0) + 1), new Map<string, number>())].filter(([x]) => x !== '?').sort((a, b) => b[1] - a[1]).slice(0, 4).map(([x]) => x)
    : [];
  const iAm = (who: string) => setGames(parseGames(pgn, who));
  const iPlayed = (side: 'w' | 'b') => setGames(games!.map((g) => ({ ...g, you: side })));
  /** What was being read, or had been read, belongs to the games just cleared. */
  const forget = () => { stop.current?.(); setReading(null); fetching.current?.abort(); kept = null; setBusy(false); setShown(PAGE); };
  const ready = site === 'pgn' ? pgn.trim().length > 0 : validUser(name);
  const run = async () => {
    forget();
    setBusy(true);
    setError('');
    setGames(null);
    const mine = (fetching.current = new AbortController());
    const show = (found: ImportedGame[]) => {
      if (mine.signal.aborted) return;
      setGames(found);
    };
    if (site !== 'pgn') kept = { site, name, games: null };
    try {
      const found = site === 'pgn' ? parseGames(pgn) : await fetchGames(site, name, show, mine.signal);
      show(found);
      if (!mine.signal.aborted && site !== 'pgn') kept = { site, name, games: found };
    } catch (e) {
      if (!mine.signal.aborted) setError(e instanceof Error && e.message === 'notfound' ? t('gimport.notfound') : t('gimport.network'));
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
    setLastGame({ moves: g.moves, you, botId: 'import', botRating: opp ?? 0, result: g.result, opponent: you === 'w' ? g.black : g.white });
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
      <div className="field"><span className="field-label">{t('gimport.from')}</span><Segmented label={t('gimport.from')} value={site} onChange={(s) => { setSite(s); setGames(null); setError(''); forget(); }} options={[{ value: 'lichess', label: 'Lichess' }, { value: 'chesscom', label: 'Chess.com' }, { value: 'pgn', label: 'PGN' }]} /></div>
      {site === 'pgn' ? (
        <textarea className="input" rows={4} value={pgn} onChange={(e) => setPgn(e.target.value)} placeholder={t('gimport.pgn')} aria-label={t('gimport.pgn')} />
      ) : (
        <label className="field">
          <span className="field-label">{t('gimport.username')}</span>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && ready && !busy) void run(); }} enterKeyHint="search" autoCapitalize="off" autoCorrect="off" spellCheck={false} aria-invalid={!!name && !validUser(name)} />
        </label>
      )}
      {error && <p className="status bad" role="alert">{error}</p>}
      {games && games.length === 0 && <Empty pose="thoughtful"><p>{t('gimport.none')}</p></Empty>}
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
            : <button type="button" className="btn btn-ico" disabled={!!reading} onClick={study}><Ico name="bulb" /><span>{reading ? t('coach.reading', { n: reading.done + 1, of: reading.of }) : t('coach.study')}</span></button>)}
          <p className="eyebrow" role="status">{t('gimport.found', { count: games.length })}</p>
          <div className="panel">
            {games.slice(0, shown).map((g) => {
              const { opp, res } = label(g);
              return (
                <button key={g.id} type="button" className="panel-row row-btn" onClick={() => open(g)}>
                  <span className="grow"><strong>{t('gimport.vs', { name: opp })}</strong><span className="muted small block">{res} · {t('gimport.moves', { count: g.turns })}{g.date ? ` · ${g.date}` : ''}</span></span>
                  <span aria-hidden="true">›</span>
                </button>
              );
            })}
          </div>
          {games.length > shown && <button type="button" className="btn secondary" onClick={() => setShown(shown + PAGE)}>{t('gimport.more')}</button>}
        </>
      )}
      <p className="muted small">{t('gimport.privacy')}</p>
      <div className="pg-foot"><button type="button" className={`btn btn-ico${games?.length ? ' secondary' : ''}`} disabled={!ready || busy} onClick={() => void run()}><Ico name="download" /><span>{busy ? t('gimport.loading') : t('gimport.go')}</span></button></div>
    </div>
  );
}
