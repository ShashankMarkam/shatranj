import { Icon } from '../app/Icon';
import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { fetchRating } from '../rating/fetchRating';
import { chooseRating, type ChosenRating } from '../rating/mapRatingToLevel';
import { saveRating } from '../rating/saveRating';
import { updateSettings } from '../progress/settings';
import { awardStamps } from '../stamps/award';
import { announceStamps } from '../stamps/events';
import { stageOf } from '../progress/stages';
import { StepChip } from '../ui/StepChip';
import { Segmented } from '../ui/Segmented';
import { Ico } from '../ui/Ico';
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
    await updateSettings({ selfRating: chosen.rating, selfSite: result.site, startLevel: chosen.level });
    announceStamps(await awardStamps());
    navigate('/start/check');
  }

  const busy = state.kind === 'loading';

  const again = () => { setUsername(''); setState({ kind: 'idle' }); };
  const found = state.kind === 'found' ? state : null;
  const stage = found ? stageOf(found.chosen.rating) : null;
  const top = stage && stage.hi === Infinity ? stage.lo + 500 : stage?.hi ?? 0;
  const pct = found && stage ? Math.max(8, Math.min(92, ((found.chosen.rating - stage.lo) / (top - stage.lo)) * 100)) : 0;
  return (
    <section className="cv" style={{ padding: 0, gap: 0 }} aria-labelledby="screen-title">
      <header className="cv-top">
        <Link to="/start" className="icon-btn back" aria-label={t('common.back')}><Icon name="back" size={22} /></Link>
        <StepChip n={3} />
      </header>
      <form className="cv ri" onSubmit={(e) => void run(e)}>
        <h1 id="screen-title" className="display">{t('screen.import.title')}</h1>
        <div className="field">
          <span className="field-label">{t('ri.site')}</span>
          <Segmented<Site> label={t('ri.site')} value={site} onChange={(v) => { setState({ kind: 'idle' }); navigate(`/start/import/${v}`, { replace: true }); }} options={[{ value: 'chesscom', label: t('site.chesscom') }, { value: 'lichess', label: t('site.lichess') }]} />
        </div>
        <label className="field">
          <span className="field-label">{t('import.username', { site: siteName })}</span>
          <span className="ri-field">
            <input
              value={username}
              onChange={(e) => { setUsername(e.target.value); if (state.kind !== 'idle') setState({ kind: 'idle' }); }}
              autoCapitalize="none" autoCorrect="off" autoComplete="off" spellCheck={false} inputMode="text" enterKeyHint="go" disabled={busy}
            />
            {found && <span className="ri-ok"><Ico name="check" size={16} />{t('ri.found')}</span>}
          </span>
        </label>
        <p className="muted small">{t('import.privacy')}</p>

        <div role="status" aria-live="polite" className="stack">
          {busy && <p className="loading"><span className="spinner" aria-hidden="true" /> {t('import.loading', { site: siteName })}</p>}
          {state.kind === 'error' && (
            <div className="card notice">
              <p>{t(`import.err.${state.code}`)}</p>
              {state.code === 'rateLimited' && secondsLeft > 0 && <p className="muted">{t('import.wait', { seconds: secondsLeft })}</p>}
            </div>
          )}
          {state.kind === 'noUsable' && <div className="card"><p>{t('import.noUsable')}</p><p className="muted">{t('import.noUsableHint')}</p></div>}
          {found && stage && (
            <div className="ri-card">
              <span className="eyebrow">{t(`import.used.${found.chosen.used}`)} · {siteName}</span>
              <p className="rating-big num" style={{ fontSize: 'var(--fs-3xl)', margin: 0, lineHeight: 1 }}>{found.chosen.rating}</p>
              {found.chosen.fromBlitz && <p className="muted small">{t('import.blitzNote')}</p>}
              <div className="ri-hr" />
              <div className="ri-stage">
                <span className="ri-badge"><img src={`/art/${stage.key === 'bishop' ? 'piece-wb' : `rank-${stage.key}`}.svg`} alt="" width="40" height="40" /></span>
                <span style={{ display: 'grid' }}>
                  <strong style={{ fontSize: 'var(--fs-m)' }}>{t('plan1.stage', { n: stage.id, name: t(`stage.${stage.key}`) })}</strong>
                  <span className="muted small num">{stage.id === 1 ? t('stage.range.first', { hi: stage.hi }) : stage.id === 6 ? t('stage.range.last', { lo: stage.lo }) : t('stage.range', { lo: stage.lo, hi: stage.hi })}</span>
                  <span className="ri-bar" aria-hidden="true"><i style={{ width: `${pct}%` }} /><span className="ri-tag num" style={{ left: `${pct}%` }}>{found.chosen.rating}</span></span>
                  <span className="row-between muted tiny num" aria-hidden="true"><span>{stage.lo}</span><span>{top}</span></span>
                </span>
              </div>
              <div className="ri-hr" />
              <p className="muted small">{t('ri.sites')}</p>
            </div>
          )}
        </div>

        <div className="cv-foot" style={{ marginTop: 'auto', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          {found ? (
            <>
              <button type="button" className="btn btn-ico" onClick={() => void thatsMe(found.result, found.chosen)}><Ico name="ok" /><span>{t('import.thatsMe')}</span></button>
              <button type="button" className="btn secondary btn-ico" onClick={again}><Ico name="userx" /><span>{t('ri.another')}</span></button>
            </>
          ) : (
            <>
              <button type="submit" className="btn btn-ico" disabled={busy || secondsLeft > 0 || username.trim() === ''}><Ico name="download" /><span>{t('import.button')}</span></button>
              <Link className="btn secondary btn-ico" to="/start/check?mode=ten"><Ico name="target" /><span>{t('ri.test')}</span></Link>
            </>
          )}
        </div>
      </form>
    </section>
  );
}
