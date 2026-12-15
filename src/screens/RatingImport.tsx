import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { fetchRating } from '../rating/fetchRating';
import { chooseRating, type ChosenRating } from '../rating/mapRatingToLevel';
import { saveRating } from '../rating/saveRating';
import { updateSettings } from '../progress/settings';
import { awardStamps } from '../stamps/award';
import { announceStamps } from '../stamps/events';
import { RatingError, type RatingErrorCode, type RatingResult, type Site } from '../rating/types';

type State =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'found'; result: RatingResult; chosen: ChosenRating }
  | { kind: 'noUsable'; result: RatingResult }
  | { kind: 'error'; code: RatingErrorCode; waitUntil?: number };

const isSite = (s: string | undefined): s is Site => s === 'chesscom' || s === 'lichess';

export default function RatingImport() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { site } = useParams();
  const [username, setUsername] = useState('');
  const [state, setState] = useState<State>({ kind: 'idle' });
  const [now, setNow] = useState(() => Date.now());

  const waitUntil = state.kind === 'error' ? state.waitUntil : undefined;
  useEffect(() => {
    if (!waitUntil) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [waitUntil]);
  const secondsLeft = waitUntil ? Math.max(0, Math.ceil((waitUntil - now) / 1000)) : 0;

  if (!isSite(site)) return <Navigate to="/start" replace />;
  const siteName = t(`site.${site}`);

  async function run(e: React.FormEvent) {
    e.preventDefault();
    if (!isSite(site) || state.kind === 'loading' || secondsLeft > 0) return;
    setState({ kind: 'loading' });
    try {
      const result = await fetchRating(site, username);
      const chosen = chooseRating(result);
      setState(chosen ? { kind: 'found', result, chosen } : { kind: 'noUsable', result });
    } catch (err) {
      const code: RatingErrorCode = err instanceof RatingError ? err.code : 'unknown';
      const wait = err instanceof RatingError && err.retryAfter ? Date.now() + err.retryAfter * 1000 : undefined;
      setNow(Date.now());
      setState({ kind: 'error', code, waitUntil: wait });
    }
  }

  async function thatsMe(result: RatingResult, chosen: ChosenRating) {
    await saveRating(result);
    await updateSettings({ selfRating: chosen.rating, selfSite: result.site });
    announceStamps(await awardStamps());
    navigate('/start/check');
  }

  const busy = state.kind === 'loading';
  const showForm = state.kind === 'idle' || state.kind === 'loading' || state.kind === 'error';

  return (
    <section className="stack" aria-labelledby="screen-title">
      <h1 id="screen-title">{t('screen.import.title')}</h1>

      {showForm && (
        <form className="stack" onSubmit={(e) => void run(e)}>
          <label className="field">
            <span className="field-label">{t('import.username', { site: siteName })}</span>
            <input
              className="input"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoCapitalize="none"
              autoCorrect="off"
              autoComplete="off"
              spellCheck={false}
              inputMode="text"
              enterKeyHint="go"
              disabled={busy}
            />
          </label>
          <button type="submit" className="btn" disabled={busy || secondsLeft > 0 || username.trim() === ''}>
            {t('import.button')}
          </button>
          <p className="muted small">{t('import.privacy')}</p>
        </form>
      )}

      <div role="status" aria-live="polite" className="stack">
        {state.kind === 'loading' && (
          <p className="loading">
            <span className="spinner" aria-hidden="true" /> {t('import.loading', { site: siteName })}
          </p>
        )}
        {state.kind === 'error' && (
          <div className="card notice">
            <p>{t(`import.err.${state.code}`)}</p>
            {state.code === 'rateLimited' && secondsLeft > 0 && (
              <p className="muted">{t('import.wait', { seconds: secondsLeft })}</p>
            )}
            {(state.code === 'offline' || state.code === 'notFound') && (
              <Link className="btn secondary" to="/start/check?mode=ten">
                {t('import.takeTest')}
              </Link>
            )}
          </div>
        )}
      </div>

      {state.kind === 'found' && (
        <div className="stack">
          <div className="card stack center">
            <span className="muted small">{state.result.username}</span>
            <p className="rating-big">{state.chosen.rating}</p>
            <p className="muted">{t(`import.used.${state.chosen.used}`)}</p>
            {state.chosen.fromBlitz && <p className="muted small">{t('import.blitzNote')}</p>}
            <h2>{t('import.level', { n: state.chosen.level, name: t(`level.${state.chosen.level}.name`) })}</h2>
          </div>
          <button type="button" className="btn" onClick={() => void thatsMe(state.result, state.chosen)}>
            {t('import.thatsMe')}
          </button>
          <button type="button" className="btn secondary" onClick={() => setState({ kind: 'idle' })}>
            {t('import.notMe')}
          </button>
          {import.meta.env.DEV && <p className="muted small">dev: read via {state.result.via}</p>}
        </div>
      )}

      {state.kind === 'noUsable' && (
        <div className="stack">
          <div className="card stack">
            <p>{t('import.noUsable')}</p>
            <p className="muted">{t('import.noUsableHint')}</p>
          </div>
          <Link className="btn" to="/start/check?mode=ten">
            {t('import.takeTest')}
          </Link>
          <button type="button" className="btn secondary" onClick={() => setState({ kind: 'idle' })}>
            {t('import.notMe')}
          </button>
          {import.meta.env.DEV && <p className="muted small">dev: read via {state.result.via}</p>}
        </div>
      )}

      <Link className="btn secondary" to="/start">
        {t('import.back')}
      </Link>
    </section>
  );
}
