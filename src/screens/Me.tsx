import { FirstUseTip } from '../ui/FirstUseTip';
import { Flair } from '../profile/Flair';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../progress/db';
import { Segmented } from '../ui/Segmented';
import { stageOf } from '../progress/stages';
import { useInstallPrompt } from '../app/install';
import { replayIntro } from '../ui/Splash';
import { Sheet } from '../ui/Sheet';
import { STAMPS } from '../stamps/catalog';
import { StampArt } from '../stamps/StampArt';
import { DebugClock } from '../ui/DebugClock';
import { useStats } from '../progress/useStats';
import { updateSettings, useSettings } from '../progress/settings';
import { RatingRow } from '../ui/RatingRow';
import { SOURCE_URL } from '../app/about';
import { CURRENT_VERSION } from '../content/updates';
import { Icon } from '../app/Icon';
import { SettingsLinks } from '../app/Frames';
import { Ico } from '../ui/Ico';
import { Avatar, useProfile } from '../profile/profile';
import { useSelfRating } from '../rating/self';

/** Me: profile, numbers, the way to every report, newest stamps; settings on the second tab. */
export default function Me() {
  const { t, i18n } = useTranslation();
  const stats = useStats();
  const settings = useSettings();
  const goal = settings?.dailyGoal ?? 1;
  const setGoal = (g: 1 | 3 | 5) => void updateSettings({ dailyGoal: g });
  const [showInstall, setShowInstall] = useState(false);
  const [goalOpen, setGoalOpen] = useState(false);
  const install = useInstallPrompt();
  const profile = useProfile();
  const earned = useLiveQuery(() => db.badges.toArray(), []);
  const earnedMap = new Map((earned ?? []).map((b) => [b.id, b.earnedAt]));
  // your newest stamps, then the next ones to earn
  const recent = [...[...earnedMap].filter(([id]) => STAMPS.some((s) => s.id === id)).sort((a, b) => b[1].localeCompare(a[1])).map(([id]) => id), ...STAMPS.filter((s) => !earnedMap.has(s.id)).map((s) => s.id)].slice(0, 6);
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'settings' ? 'settings' : 'stats';
  const setTab = (v: 'stats' | 'settings') => setParams(v === 'settings' ? { tab: v } : {}, { replace: true });
  const self = useSelfRating();

  return (
    <section className="page" aria-labelledby="screen-title">
      <div className="page-head">
        <div className="me-head">
          <Avatar avatar={profile.avatar} size={60} />
          <div className="grow">
            <h1 id="screen-title"><span>{profile.name || t('me.guest')}</span><Flair id={profile.flair} size={22} /></h1>
            {profile.username && <p className="me-user muted">@{profile.username}</p>}
            <p className="me-rank">
              <span title={t('me.myRating')}><Icon name="chart" size={16} /><b className="num">{self.rating}</b></span>
              <span><Icon name="crown" size={16} />{t(`stage.${stageOf(self.rating).key}`)}</span>
            </p>
          </div>
          <Link className="btn secondary compact me-edit" to="/me/profile" aria-label={t('me.editProfile')} title={t('me.editProfile')}><Ico name="edit" size={20} /></Link>
        </div>
      </div>
      <Segmented swipe label={t('me.tabs')} value={tab} options={[{ value: 'stats', label: t('me.tab.stats') }, { value: 'settings', label: t('me.settings') }]} onChange={setTab} />
      {tab === "settings" && <FirstUseTip feature="settings" />}
      {tab === 'stats' ? (
      <>
      <div className="me-stats">
        {([['me.streak', stats.streak, 'flame', '/me/streak'], ['me.xp', stats.xp, 'sparkle', '/me/stamps'], ['me.lessons', stats.lessons, 'kitaab', '/learn']] as const).map(([k, v, icon, to]) => (
          <Link key={k} to={to}><span className="me-stat-ico"><Icon name={icon} size={30} /></span><span>{t(k)}</span><b className="num">{v}</b>{k === "me.streak" && <span className="tiny muted best-streak">{t("me.bestStreak")}: {stats.best}</span>}</Link>
        ))}
      </div>
      <div className="big-tiles low" style={{ ['--n' as string]: 6 }}>
        {([['/learn?tab=report', 'goti', 'sk.title'], ['/me/ratings', 'chart', 'me.c.rating'], ['/me/week', 'calendar', 'overhaul.weekAndPlan'], ['/me/path', 'up', 'me.c.path'], ['/me/recap', 'sparkle', 'recap.title'], ['/play/import', 'kitaab', 'overhaul.importGames']] as const).map(([to, icon, k]) => (
          <Link key={to} to={to}><Icon name={icon} size={40} /><strong>{t(k)}</strong></Link>
        ))}
      </div>
      <Link className="card me-album" to="/me/stamps">
        <span className="row-between"><strong className="h2">{t('stamp.album')}</strong><span className="muted small num">{t('stamp.count', { earned: STAMPS.filter((st) => earnedMap.has(st.id)).length, total: STAMPS.length })}</span><Ico name="fwd" /></span>
        <span className="me-recent">{recent.map((id) => <StampArt key={id} id={id} earned={earnedMap.has(id)} size={84} />)}</span>
      </Link>
      </>
      ) : (
      <>
      {([
        ['me.group.play', <>
          <RatingRow />
          <button type="button" onClick={() => setGoalOpen(true)}><Icon name="goti" size={30} /><strong>{t('me.goal')}</strong><span className="count-chip" title={t('me.goalN', { count: goal })}>{goal}</span></button>
          <SettingsLinks only={['/me/board', '/me/play', '/me/access']} />
        </>],
        ['me.group.app', <>
          <SettingsLinks only={['/me/account', '/me/privacy', '/me/display', '/me/language', '/me/data']} />
          <button type="button" onClick={() => (install ? void install() : setShowInstall(true))}><Icon name="phone" size={30} /><strong>{t('me.install')}</strong></button>
        </>],
        ['me.group.about', <>
          <Link to="/updates"><Icon name="sparkle" size={30} /><strong>{t('me.updates')}</strong><span className="count-chip wide-only">{CURRENT_VERSION}</span></Link>
          {/* a plain link: these pages are outside the app, and search engines follow it to them */}
          <a href={i18n.language.startsWith('hi') ? '/free/hi/' : '/free/'}><Icon name="eye" size={30} /><strong>{t('me.freeTools')}</strong></a>
          <Link to="/heritage"><Icon name="scroll" size={30} /><strong>{t('hr.title')}</strong></Link>
          <Link to="/credits"><Icon name="kitaab" size={30} /><strong>{t('me.credits')}</strong></Link>
          {SOURCE_URL && <a href={SOURCE_URL} target="_blank" rel="noreferrer"><Icon name="code" size={30} /><strong>{t('me.source')}</strong></a>}
          <button type="button" onClick={replayIntro}><Icon name="replay" size={30} /><strong>{t('me.replayIntro')}</strong></button>
          <SettingsLinks only={['/donate']} />
        </>],
      ] as const).map(([k, rows]) => (
        <section key={k} className="me-group" aria-labelledby={k}>
          <h2 id={k}>{t(k)}</h2>
          <div className="me-set"><div className="list-rows card-rows">{rows}</div></div>
        </section>
      ))}
      </>
      )}

      {goalOpen && (
        <Sheet title={t('me.goal')} onClose={() => setGoalOpen(false)}>
          <Segmented label={t('me.goal')} value={goal} onChange={(g) => { setGoal(g); setGoalOpen(false); }} options={([1, 3, 5] as const).map((n) => ({ value: n, label: t('me.goalN', { count: n }) }))} />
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
