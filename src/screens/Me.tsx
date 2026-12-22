import { useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../progress/db';
import { LanguagePicker } from '../app/LanguagePicker';
import { Icon } from '../app/Icon';
import { Segmented } from '../ui/Segmented';
import { RANKS, rankOf } from '../progress/rank';
import { useInstallPrompt } from '../app/install';
import { setThemeChoice, useThemeChoice, type ThemeChoice } from '../app/theme';
import { replayIntro } from '../ui/Splash';
import { Sheet } from '../ui/Sheet';
import { STAMPS, findStamp } from '../stamps/catalog';
import { StampArt } from '../stamps/StampArt';
import { DebugClock } from '../ui/DebugClock';
import { useStats } from '../progress/useStats';
import { updateSettings } from '../progress/settings';
import { RESET_WORD, resetAll, resetConfirmed } from '../progress/reset';
import { SOURCE_URL } from '../app/about';
import { CURRENT_VERSION } from '../content/updates';
import { AccountPanel } from './AccountPanel';
import { Avatar, useProfile } from '../profile/profile';
import { signOut } from '../sync/account';
import { stageOf } from '../progress/stages';
import { useSelfRating } from '../rating/self';

/** Me: profile, stamps, badges, settings. */
export default function Me() {
  const { t } = useTranslation();
  const rating = useLiveQuery(() => db.rating.get('main'), []);
  const stats = useStats();
  const settings = useLiveQuery(() => db.settings.get('main'), []);
  const goal = settings?.dailyGoal ?? 1;
  const rank = rankOf(stats.xp);
  const setGoal = (g: 1 | 3 | 5) => void updateSettings({ dailyGoal: g });
  const [showInstall, setShowInstall] = useState(false);
  const install = useInstallPrompt();
  const [showReset, setShowReset] = useState(false);
  const [typed, setTyped] = useState('');
  const [resetting, setResetting] = useState(false);
  const theme = useThemeChoice();
  const profile = useProfile();
  const earned = useLiveQuery(() => db.badges.toArray(), []);
  const earnedMap = new Map((earned ?? []).map((b) => [b.id, b.earnedAt]));
  const [openStamp, setOpenStamp] = useState<string | null>(null);
  const [tab, setTab] = useState<'stats' | 'settings'>('stats');
  const self = useSelfRating();
  const stage = stageOf(self.rating);
  // Four stamps up front: the ones you have, then the next ones to earn.
  const shown = [...STAMPS.filter((st) => earnedMap.has(st.id)), ...STAMPS.filter((st) => !earnedMap.has(st.id))].slice(0, 4);

  return (
    <section className="page" aria-labelledby="screen-title">
      <div className="page-head">
        <div className="me-head">
          <Avatar avatar={profile.avatar} />
          <div className="grow">
            <h1 id="screen-title">{profile.name || t('me.guest')}</h1>
            <p className="muted">{profile.username ? `@${profile.username} · ` : ''}{t('plan1.stage', { n: stage.id, name: t(`stage.${stage.key}`) })} · {self.rating} · {t('me.rank', { rank: t(`rank.${RANKS[rank.index]}`) })}</p>
          </div>
          <Link className="btn secondary compact" to="/me/profile">{t('me.editProfile')}</Link>
        </div>
      </div>
      <Segmented label={t('me.tabs')} value={tab} options={[{ value: 'stats', label: t('me.tab.stats') }, { value: 'settings', label: t('me.settings') }]} onChange={setTab} />
      {tab === 'stats' ? (
      <>
      <ul className="me-stamps" aria-label={t('me.stamps')}>
        {shown.map((st) => {
          const got = earnedMap.has(st.id);
          return (
            <li key={st.id}>
              <button type="button" className="album-item" onClick={() => setOpenStamp(st.id)} aria-label={`${t(`stamp.${st.id}.name`)}, ${got ? t('me.earned') : t('me.locked')}`}>
                <StampArt id={st.id} earned={got} size={64} />
                <span className="tiny">{t(`stamp.${st.id}.name`)}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="me-cards">
        <Link className="card me-card" to="/concepts"><span className="muted tiny">{t('me.c.skills')}</span><strong>{t('me.c.skills.v')}</strong></Link>
        <Link className="card me-card" to="/me/ratings"><span className="muted tiny">{t('me.c.rating')}</span><strong>{rating?.used ? rating[rating.used]?.rating : self.rating}</strong></Link>
        <Link className="card me-card" to="/me/week"><span className="muted tiny">{t('me.c.week')}</span><strong>{t('me.c.week.v')}</strong></Link>
        <Link className="card me-card" to="/me/path"><span className="muted tiny">{t('me.c.path')}</span><strong>{t('me.c.path.v', { n: stage.id })}</strong></Link>
      </div>
      <div className="rows">
        <div className="cell r1c1">
          <h2>{t('me.progress')}</h2>
          <div className="panel tiles">
            <div className="tile"><b>{stats.streak}</b><span className="eyebrow">{t('me.streak')}</span></div>
            <div className="tile"><b>{stats.xp}</b><span className="eyebrow">{t('me.xp')}</span></div>
            <div className="tile"><b>{stats.lessons}</b><span className="eyebrow">{t('me.lessons')}</span></div>
            <div className="tile"><b>{stats.best}</b><span className="eyebrow">{t('me.bestStreak')}</span></div>
          </div>
        </div>

        <div className="cell r1c2">
          <h2>{t('me.rating')}</h2>
          <div className="panel">
            <div className="panel-row">
              {rating ? (
                <>
                  <span className="grow">
                    <span className="muted small block">{t(`site.${rating.site}`)} · {rating.username}</span>
                    <span className="rating-mid block">{rating.used ? rating[rating.used]?.rating : t('rating.none')}</span>
                    <span className="muted small block">{t('me.readOn', { date: new Date(rating.readAt).toLocaleDateString() })}</span>
                  </span>
                  <Link className="btn secondary compact" to={`/start/import/${rating.site}`}>{t('me.reimport')}</Link>
                </>
              ) : (
                <>
                  <span className="grow muted">{t('me.noRating')}</span>
                  <Link className="btn secondary compact" to="/start">{t('me.findLevel')}</Link>
                </>
              )}
            </div>
            <Link className="panel-row" to="/me/ratings"><span className="grow">{t('ratings.link')}</span><span aria-hidden="true">›</span></Link>
            <Link className="panel-row" to="/me/insights"><span className="grow">{t('insights.link')}</span><span aria-hidden="true">›</span></Link>
            <Link className="panel-row" to="/me/path"><span className="grow">{t('path.title')}</span><span aria-hidden="true">›</span></Link>
            <Link className="panel-row" to="/me/week"><span className="grow">{t('week.title')}</span><span aria-hidden="true">›</span></Link>
            <Link className="panel-row" to="/me/plan"><span className="grow">{t('plan.title')}</span><span aria-hidden="true">›</span></Link>
            <Link className="panel-row" to="/me/streak"><span className="grow">{t('streak.title')}</span><span aria-hidden="true">›</span></Link>
          </div>
        </div>

        <div className="cell r2c1">
          <h2>{t('me.stamps')}</h2>
          <div className="card stack">
            <div className="meter" role="img" aria-label={t('me.rankProgress', { pct: rank.pct })}><i style={{ width: `${rank.pct}%` }} /></div>
            <ul className="stamps">
              {RANKS.map((r, i) => (
                <li key={r} className={i <= rank.index ? 'earned' : 'locked'}>
                  <span className="stamp-card" aria-hidden="true">
                    <Icon name={i <= rank.index ? 'ghoda' : 'lock'} size={34} width={2.6} />
                  </span>
                  <span className="eyebrow">{t(`rank.${r}`)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="cell r2c2">
          <h2>{t('stamp.album')}</h2>
          <div className="card stack">
            <p className="muted small">{t('stamp.count', { earned: STAMPS.filter((st) => earnedMap.has(st.id)).length, total: STAMPS.length })}</p>
            <ul className="album">
              {STAMPS.map((st) => {
                const got = earnedMap.has(st.id);
                return (
                  <li key={st.id}>
                    <button type="button" className="album-item" onClick={() => setOpenStamp(st.id)} aria-label={`${t(`stamp.${st.id}.name`)}, ${got ? t('me.earned') : t('me.locked')}`}>
                      <StampArt id={st.id} earned={got} size={92} />
                      <span className="small">{t(`stamp.${st.id}.name`)}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
      </>
      ) : (
      <>
      <AccountPanel />
      <div className="rows">
        <div className="cell r1c1">
          <h2>{t('me.settings')}</h2>
          <div className="panel auto-rows">
            <div className="panel-row stacked">
              <p className="field-label">{t('screen.profile.language')}</p>
              <LanguagePicker />
            </div>
            <div className="panel-row stacked">
              <p className="field-label">{t('theme.title')}</p>
              <Segmented<ThemeChoice> label={t('theme.title')} value={theme} onChange={setThemeChoice} options={[{ value: 'system', label: t('theme.system') }, { value: 'light', label: t('theme.light') }, { value: 'dark', label: t('theme.dark') }]} />
            </div>
            <div className="panel-row stacked">
              <p className="field-label">{t('me.goal')}</p>
              <Segmented label={t('me.goal')} value={goal} onChange={setGoal} options={([1, 3, 5] as const).map((n) => ({ value: n, label: t('me.goalN', { count: n }) }))} />
            </div>
            <Link className="panel-row" to="/me/board">
              <Icon name="board" size={36} />
              <span className="grow">
                <strong>{t('bset.title')}</strong>
                <span className="muted small block">{t('bset.sub')}</span>
              </span>
              <span className="go" aria-hidden="true">›</span>
            </Link>
            <Link className="panel-row" to="/me/access">
              <Icon name="eye" size={36} />
              <span className="grow">
                <strong>{t('acc.title')}</strong>
                <span className="muted small block">{t('acc.sub')}</span>
              </span>
              <span className="go" aria-hidden="true">›</span>
            </Link>
          </div>
        </div>

        <div className="cell r1c2">
          <h2>{t('me.about')}</h2>
          <div className="panel">
            <button type="button" className="panel-row panel-button" onClick={() => (install ? void install() : setShowInstall(true))}>
              <Icon name="stamp" size={36} />
              <span className="grow">
                <strong>{t('me.install')}</strong>
                <span className="muted small block">{t('me.install.sub')}</span>
              </span>
              <span className="go" aria-hidden="true">›</span>
            </button>
            <Link className="panel-row" to="/credits">
              <Icon name="kitaab" size={36} />
              <span className="grow">
                <strong>{t('me.credits')}</strong>
                <span className="muted small block">{t('me.credits.sub')}</span>
              </span>
              <span className="go" aria-hidden="true">›</span>
            </Link>
            <Link className="panel-row" to="/updates">
              <Icon name="kitaab" size={36} />
              <span className="grow"><strong>{t('me.updates')}</strong><span className="muted small block">{t('me.updates.sub', { version: CURRENT_VERSION })}</span></span>
              <span className="go" aria-hidden="true">›</span>
            </Link>
            <Link className="panel-row" to="/privacy">
              <Icon name="lock" size={36} />
              <span className="grow"><strong>{t('me.privacy')}</strong><span className="muted small block">{t('me.privacy.sub')}</span></span>
              <span className="go" aria-hidden="true">›</span>
            </Link>
            {SOURCE_URL && (
              <a className="panel-row" href={SOURCE_URL} target="_blank" rel="noreferrer">
                <Icon name="tick" size={36} />
                <span className="grow"><strong>{t('me.source')}</strong></span>
                <span className="go" aria-hidden="true">›</span>
              </a>
            )}
            <button type="button" className="panel-row panel-button" onClick={replayIntro}>
              <Icon name="kamal" size={36} />
              <span className="grow"><strong>{t('me.replayIntro')}</strong></span>
              <span className="go" aria-hidden="true">›</span>
            </button>
          </div>
        </div>
      </div>
      </>
      )}

      {openStamp && (
        <Sheet title={t(`stamp.${openStamp}.name`)} onClose={() => setOpenStamp(null)}>
          <div className="center"><StampArt id={openStamp} earned={earnedMap.has(openStamp)} size={120} /></div>
          <p className="muted"><strong>{t('stamp.how')}</strong> {t(`stamp.${openStamp}.how`)}</p>
          <p className="small">
            {earnedMap.has(openStamp)
              ? t('stamp.earnedOn', { date: new Date(earnedMap.get(openStamp) ?? '').toLocaleDateString() })
              : findStamp(openStamp)?.soon ? t('stamp.soon') : t('stamp.locked')}
          </p>
        </Sheet>
      )}

      {showInstall && (
        <Sheet title={t('me.install')} onClose={() => setShowInstall(false)}>
          <p><strong>{t('install.android')}</strong> {t('install.android.p')}</p>
          <p><strong>{t('install.ios')}</strong> {t('install.ios.p')}</p>
          <button type="button" className="btn" onClick={() => setShowInstall(false)}>{t('common.close')}</button>
        </Sheet>
      )}
      {showReset && (
        <Sheet title={t('me.reset')} onClose={() => !resetting && setShowReset(false)}>
          <p>{t('reset.warn')}</p>
          <label className="field-label" htmlFor="reset-word">{t('reset.type', { word: RESET_WORD })}</label>
          <input id="reset-word" className="text-input" value={typed} onChange={(e) => setTyped(e.target.value)} autoCapitalize="characters" autoCorrect="off" autoComplete="off" spellCheck={false} />
          <button type="button" className="btn danger" disabled={!resetConfirmed(typed) || resetting} onClick={() => { setResetting(true); void signOut().then(resetAll).then(() => { window.location.assign('/welcome'); }); }}>{t('reset.confirm')}</button>
          <button type="button" className="btn secondary" disabled={resetting} onClick={() => setShowReset(false)}>{t('common.cancel')}</button>
        </Sheet>
      )}
      {settings?.persisted === false && <p className="muted small center" role="note">{t('me.persistNote')}</p>}
      <DebugClock />
      <div className="foot-row">
        <button type="button" className="btn secondary danger" onClick={() => { setTyped(''); setShowReset(true); }}>{t('me.reset')}</button>
        <p className="muted small center">{t('me.version', { v: '0.1.0' })}</p>
      </div>
    </section>
  );
}
