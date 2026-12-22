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
import { Icon } from '../app/Icon';
import { Piece } from '../ui/Piece';
import { Avatar, useProfile } from '../profile/profile';
import { stageOf } from '../progress/stages';
import { useSelfRating } from '../rating/self';

const RANK_PIECE = ['wP', 'wN', 'wB', 'wR', 'wQ', 'wK'];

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
  const profile = useProfile();
  const earned = useLiveQuery(() => db.badges.toArray(), []);
  const earnedMap = new Map((earned ?? []).map((b) => [b.id, b.earnedAt]));
  const [openStamp, setOpenStamp] = useState<string | null>(null);
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'settings' ? 'settings' : 'stats';
  const setTab = (v: 'stats' | 'settings') => setParams(v === 'settings' ? { tab: v } : {}, { replace: true });
  const self = useSelfRating();
  const stage = stageOf(self.rating);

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
      <div className="stat4 card">
        {([['me.streak', stats.streak, 'diya'], ['me.xp', stats.xp, 'goti'], ['me.lessons', stats.lessons, 'kitaab'], ['me.bestStreak', stats.best, 'crown']] as const).map(([k, v, icon]) => <span key={k}><Icon name={icon} size={28} /><b className="num">{v}</b><span className="muted tiny">{t(k)}</span></span>)}
      </div>
      <div className="big-tiles" style={{ ['--n' as string]: 8 }}>
        {([['/me/skills', 'eye', 'sk.title'], ['/me/ratings', 'patang', 'me.c.rating'], ['/me/week', 'surya', 'me.c.week'], ['/me/path', 'up', 'me.c.path'], ['/me/insights', 'board', 'insights.link'], ['/me/plan', 'chand', 'plan.title'], ['/me/streak', 'diya', 'streak.title'], [rating ? `/start/import/${rating.site}` : '/start', 'cloud', rating ? 'me.reimport' : 'me.findLevel']] as const).map(([to, icon, k]) => (
          <Link key={to} to={to}><Icon name={icon} size={40} /><strong>{t(k)}</strong></Link>
        ))}
      </div>
      <h2>{t('me.stamps')}</h2>
      <div className="card stack">
        <div className="meter" role="img" aria-label={t('me.rankProgress', { pct: rank.pct })}><i style={{ width: `${rank.pct}%` }} /></div>
        <ul className="rank-row">
          {RANKS.map((r, i) => (
            <li key={r} className={i === rank.index ? 'here' : i < rank.index ? 'earned' : 'locked'}>
              <span className="rank-disc" aria-hidden="true"><Piece code={RANK_PIECE[i]} size={52} /></span>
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
          <div className="list-rows card-rows">
            {([['/me/account', 'person', 'account.h'], ['/me/privacy', 'lock', 'me.privacy'], ['/me/board', 'board', 'bset.title'], ['/me/display', 'palette', 'me.row.display'], ['/me/language', 'globe', 'me.row.language'], ['/me/data', 'cloud', 'me.row.data'], ['/me/access', 'keys', 'acc.title']] as const).map(([to, icon, k]) => (
              <Link key={to} to={to}><Icon name={icon} size={30} /><strong>{t(k)}</strong></Link>
            ))}
          </div>
        </div>
        <div className="stack">
          <div className="card stack goal-card">
            <span className="with-ico"><Icon name="goti" size={30} /><strong>{t('me.goal')}</strong></span>
            <Segmented label={t('me.goal')} value={goal} onChange={setGoal} options={([1, 3, 5] as const).map((n) => ({ value: n, label: t('me.goalN', { count: n }) }))} />
          </div>
          <div className="list-rows card-rows">
            <button type="button" onClick={() => (install ? void install() : setShowInstall(true))}><Icon name="phone" size={30} /><strong>{t('me.install')}</strong></button>
            <Link to="/updates"><Icon name="sparkle" size={30} /><strong>{t('me.updates')}</strong><span className="count-chip">{CURRENT_VERSION}</span></Link>
            <Link to="/heritage"><Icon name="scroll" size={30} /><strong>{t('hr.title')}</strong></Link>
            <Link to="/credits"><Icon name="kitaab" size={30} /><strong>{t('me.credits')}</strong></Link>
            {SOURCE_URL && <a href={SOURCE_URL} target="_blank" rel="noreferrer"><Icon name="code" size={30} /><strong>{t('me.source')}</strong></a>}
            <button type="button" onClick={replayIntro}><Icon name="replay" size={30} /><strong>{t('me.replayIntro')}</strong></button>
          </div>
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
