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

/** Bring in games from Chess.com, Lichess or a PGN file and review them here. Nothing is stored: games live in this tab. */
export default function ImportGames() {
  const { t } = useTranslation();
  const go = useNavigate();
  const [site, setSite] = useState<Site>('lichess');
  const [name, setName] = useState('');
  const [pgn, setPgn] = useState('');
  const [games, setGames] = useState<ImportedGame[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [reading, setReading] = useState<Reading | 'done' | null>(null); // Sheru learning from these games
  const stop = useRef<(() => void) | null>(null);
  useEffect(() => () => stop.current?.(), []);
  const study = () => { stop.current?.(); setReading({ done: 0, of: games!.length }); stop.current = readImported(games!, (r) => setReading(r ?? 'done')); };

  const ready = site === 'pgn' ? pgn.trim().length > 0 : validUser(name);
  const run = async () => {
    setBusy(true);
    setError('');
    setGames(null);
    try {
      const found = site === 'pgn' ? parseGames(pgn) : await fetchGames(site, name);
      setGames(found);
    } catch (e) {
      setError(e instanceof Error && e.message === 'notfound' ? t('gimport.notfound') : t('gimport.network'));
    } finally {
      setBusy(false);
    }
  };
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
      <p className="muted">{t('gimport.intro')}</p>
      <div className="field"><span className="field-label">{t('gimport.from')}</span><Segmented label={t('gimport.from')} value={site} onChange={(s) => { setSite(s); setGames(null); setError(''); }} options={[{ value: 'lichess', label: 'Lichess' }, { value: 'chesscom', label: 'Chess.com' }, { value: 'pgn', label: 'PGN' }]} /></div>
      {site === 'pgn' ? (
        <textarea className="input" rows={4} value={pgn} onChange={(e) => setPgn(e.target.value)} placeholder={t('gimport.pgn')} aria-label={t('gimport.pgn')} />
      ) : (
        <label className="field">
          <span className="field-label">{t('gimport.username')}</span>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} autoCapitalize="off" autoCorrect="off" spellCheck={false} aria-invalid={!!name && !validUser(name)} />
        </label>
      )}
      {error && <p className="status bad" role="alert">{error}</p>}
      {games && games.length === 0 && <Empty pose="thoughtful"><p>{t('gimport.none')}</p></Empty>}
      {games && games.length > 0 && (
        <>
          {games.some((g) => g.you) && (reading === 'done' ? <Link className="btn btn-ico" to="/learn?tab=report"><Ico name="bulb" /><span>{t('coach.see')}</span></Link>
            : <button type="button" className="btn btn-ico" disabled={!!reading} onClick={study}><Ico name="bulb" /><span>{reading ? t('coach.reading', { n: reading.done + 1, of: reading.of }) : t('coach.study')}</span></button>)}
          <p className="eyebrow" role="status">{t('gimport.found', { count: games.length })}</p>
          <div className="panel">
            {games.map((g) => {
              const { opp, res } = label(g);
              return (
                <button key={g.id} type="button" className="panel-row row-btn" onClick={() => open(g)}>
                  <span className="grow"><strong>{t('gimport.vs', { name: opp })}</strong><span className="muted small block">{res} · {t('gimport.moves', { count: Math.ceil(g.moves.length / 2) })}{g.date ? ` · ${g.date}` : ''}</span></span>
                  <span aria-hidden="true">›</span>
                </button>
              );
            })}
          </div>
        </>
      )}
      <p className="muted small">{t('gimport.privacy')}</p>
      <div className="pg-foot"><button type="button" className={`btn btn-ico${games?.length ? ' secondary' : ''}`} disabled={!ready || busy} onClick={() => void run()}><Ico name="download" /><span>{busy ? t('gimport.loading') : t('gimport.go')}</span></button></div>
    </div>
  );
}
