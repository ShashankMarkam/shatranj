import { Flair } from '../profile/Flair';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../progress/db';
import { Segmented } from '../ui/Segmented';
import { RANKS, RANK_XP, rankOf } from '../progress/rank';
import { useInstallPrompt } from '../app/install';
import { replayIntro } from '../ui/Splash';
import { Sheet } from '../ui/Sheet';
import { STAMPS, STAMP_SETS } from '../stamps/catalog';
import { StampArt } from '../stamps/StampArt';
import { DebugClock } from '../ui/DebugClock';
import { useStats } from '../progress/useStats';
import { updateSettings } from '../progress/settings';
import { SOURCE_URL } from '../app/about';
import { CURRENT_VERSION } from '../content/updates';
import { Avatar, useProfile } from '../profile/profile';
import { useAccount } from '../sync/account';
import { loadSkills, nextFocus } from '../progress/skills';
import { stageOf } from '../progress/stages';
import { useSelfRating } from '../rating/self';

const RANK_PIECE = ['pawn', 'knight', 'rook', 'bishop', 'queen', 'king'];

/** Me: profile, stamps, badges, settings. */
export default function Me() {
  const { t, i18n } = useTranslation();
  const { signedIn } = useAccount();
  const skills = useLiveQuery(loadSkills, []);
  const focus = skills?.some((x) => x.pct !== null) ? nextFocus(skills) : null;
  const rating = useLiveQuery(() => db.rating.get('main'), []);
  const stats = useStats();
  const settings = useLiveQuery(() => db.settings.get('main'), []);
  const goal = settings?.dailyGoal ?? 1;
  const rank = rankOf(stats.xp);
  const setGoal = (g: 1 | 3 | 5) => void updateSettings({ dailyGoal: g });
  const [showInstall, setShowInstall] = useState(false);
  const install = useInstallPrompt();
  const profile = useProfile();
  const earned = useLiveQuery(() => db.badges.toArray(), []);
  const earnedMap = new Map((earned ?? []).map((b) => [b.id, b.earnedAt]));
  const [openStamp, setOpenStamp] = useState<string | null>(null);
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'settings' ? 'settings' : 'stats';
  const setTab = (v: 'stats' | 'settings') => setParams(v === 'settings' ? { tab: v } : {}, { replace: true });
  const self = useSelfRating();
  const stage = stageOf(self.rating);
  // Four stamps up front: your newest ones, then the next ones to earn.
  const shown = [...STAMPS.filter((st) => earnedMap.has(st.id)).sort((a, b) => (earnedMap.get(b.id) ?? '').localeCompare(earnedMap.get(a.id) ?? '')).slice(0, 3), ...STAMPS.filter((st) => !earnedMap.has(st.id))].slice(0, 4);

  return (
    <section className="page" aria-labelledby="screen-title">
      <div className="page-head">
        <div className="me-head">
          <Avatar avatar={profile.avatar} />
          <div className="grow">
            <h1 id="screen-title">{profile.name || t('me.guest')} <Flair id={profile.flair} size={26} /></h1>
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
        <Link className="card me-card" to="/me/skills"><span className="muted tiny">{t('me.c.skills')}</span><strong>{focus ? t('me.c.next', { skill: t(`sk.${focus.id}`) }) : t('me.c.skills.v')}</strong></Link>
        <Link className="card me-card" to="/me/ratings"><span className="muted tiny">{t('me.c.rating')}</span><strong>{rating?.used ? rating[rating.used]?.rating : self.rating}</strong></Link>
        <Link className="card me-card" to="/me/week"><span className="muted tiny">{t('me.c.week')}</span><strong>{t('me.c.week.v')}</strong></Link>
        <Link className="card me-card" to="/me/path"><span className="muted tiny">{t('me.c.path')}</span><strong>{t('me.c.path.v', { n: stage.id })}</strong></Link>
      </div>
      <div className="card stat4">
        {([['me.streak', stats.streak], ['me.xp', stats.xp], ['me.lessons', stats.lessons], ['me.bestStreak', stats.best]] as const).map(([k, v]) => <span key={k}><b className="num">{v}</b><span className="muted tiny">{t(k)}</span></span>)}
      </div>
      <div className="panel">
        <Link className="panel-row slim" to="/me/insights"><span className="grow"><strong>{t('insights.link')}</strong></span><span className="chev" aria-hidden="true">›</span></Link>
        <Link className="panel-row slim" to="/me/plan"><span className="grow"><strong>{t('plan.title')}</strong></span><span className="chev" aria-hidden="true">›</span></Link>
        <Link className="panel-row slim" to="/me/streak"><span className="grow"><strong>{t('streak.title')}</strong></span><span className="chev" aria-hidden="true">›</span></Link>
        <Link className="panel-row slim" to={rating ? `/start/import/${rating.site}` : '/start'}><span className="grow"><strong>{t(rating ? 'me.reimport' : 'me.findLevel')}</strong>{rating && <span className="muted tiny">{t(`site.${rating.site}`)} · {rating.username} · {t('me.readOn', { date: new Date(rating.readAt).toLocaleDateString(i18n.language) })}</span>}</span><span className="chev" aria-hidden="true">›</span></Link>
      </div>
      <h2>{t('me.stamps')}</h2>
      <div className="card stack">
        <div className="meter" role="img" aria-label={t('me.rankProgress', { pct: rank.pct })}><i style={{ width: `${rank.pct}%` }} /></div>
        <ul className="rank-row">
          {RANKS.map((r, i) => (
            <li key={r} className={i === rank.index ? 'here' : i < rank.index ? 'earned' : 'locked'}>
              <span className="rank-disc" aria-hidden="true"><img src={`/art/rank-${RANK_PIECE[i]}.svg`} alt="" width="40" height="40" /></span>
              <strong className="small">{t(`rank.${r}`)}</strong>
              <span className="muted tiny num">{t('rank.from', { n: RANK_XP[i] })}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="row-between"><h2 style={{ margin: 0 }}>{t('stamp.album')}</h2><span className="muted small num">{t('stamp.count', { earned: STAMPS.filter((st) => earnedMap.has(st.id)).length, total: STAMPS.length })}</span></div>
      <div className="card stack">
        {STAMP_SETS.map((set) => (
          <section key={set} className="stack" aria-label={t(`stamp.set.${set}`)}>
            <h3 className="album-h">{t(`stamp.set.${set}`)}</h3>
            <ul className="album">
              {STAMPS.filter((st) => st.set === set).map((st) => {
                const got = earnedMap.has(st.id);
                return (
                  <li key={st.id}>
                    <button type="button" className="album-item" onClick={() => setOpenStamp(st.id)} aria-label={`${t(`stamp.${st.id}.name`)}, ${got ? t('me.earned') : t('me.locked')}`}>
                      <StampArt id={st.id} earned={got} size={84} />
                      <span className="small">{t(`stamp.${st.id}.name`)}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
      </>
      ) : (
      <>
      <div className="two-up">
        <div className="stack">
          <div className="panel">
            <div className="panel-row stacked">
              <p className="field-label">{t('me.goal')}</p>
              <Segmented label={t('me.goal')} value={goal} onChange={setGoal} options={([1, 3, 5] as const).map((n) => ({ value: n, label: t('me.goalN', { count: n }) }))} />
            </div>
          </div>
          <div className="panel">
            {([['/me/account', 'account.h', signedIn ? 'account.signedIn' : 'ac.guest'], ['/me/privacy', 'me.privacy', 'me.row.privacy.sub'], ['/me/board', 'bset.title', 'bset.sub'], ['/me/display', 'me.row.display', 'me.row.display.sub'], ['/me/language', 'me.row.language', 'me.row.language.sub'], ['/me/data', 'me.row.data', 'me.row.data.sub'], ['/me/access', 'acc.title', 'acc.sub']] as const).map(([to, a, b]) => (
              <Link key={to} className="panel-row" to={to}><span className="grow"><strong>{t(a)}</strong><span className="muted small">{t(b)}</span></span><span className="chev" aria-hidden="true">›</span></Link>
            ))}
          </div>
        </div>
        <div className="stack">
          <div className="panel">
            <button type="button" className="panel-row row-btn" onClick={() => (install ? void install() : setShowInstall(true))}><span className="grow"><strong>{t('me.install')}</strong><span className="muted small">{t('me.install.sub')}</span></span><span className="chev" aria-hidden="true">›</span></button>
            {([['/updates', t('me.updates'), t('me.updates.sub', { version: CURRENT_VERSION })], ['/heritage', t('hr.title'), t('hr.sub')], ['/credits', t('me.credits'), t('me.credits.sub')]] as const).map(([to, a, b]) => (
              <Link key={to} className="panel-row" to={to}><span className="grow"><strong>{a}</strong><span className="muted small">{b}</span></span><span className="chev" aria-hidden="true">›</span></Link>
            ))}
            {SOURCE_URL && <a className="panel-row" href={SOURCE_URL} target="_blank" rel="noreferrer"><span className="grow"><strong>{t('me.source')}</strong></span><span className="chev" aria-hidden="true">›</span></a>}
            <button type="button" className="panel-row row-btn" onClick={replayIntro}><span className="grow"><strong>{t('me.replayIntro')}</strong></span><span className="chev" aria-hidden="true">›</span></button>
          </div>
          <p className="muted small">{t('me.version', { v: CURRENT_VERSION })}</p>
        </div>
      </div>
      </>
      )}

      {openStamp && (
        <Sheet title={t(`stamp.${openStamp}.name`)} onClose={() => setOpenStamp(null)}>
          <div className="center"><StampArt id={openStamp} earned={earnedMap.has(openStamp)} size={168} thump={earnedMap.has(openStamp)} /></div>
          <p className="stamp-why">{t(`stamp.${openStamp}.why`)}</p>
          <p className="muted"><strong>{t('stamp.how')}</strong> {t(`stamp.${openStamp}.how`)}</p>
          <p className="small">
            {earnedMap.has(openStamp)
              ? t('stamp.earnedOn', { date: new Date(earnedMap.get(openStamp) ?? '').toLocaleDateString() })
              : t('stamp.locked')}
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
      {settings?.persisted === false && <p className="muted small center" role="note">{t('me.persistNote')}</p>}
      <DebugClock />
    </section>
  );
}
