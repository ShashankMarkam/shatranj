import { useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useLiveQuery } from 'dexie-react-hooks';
import { Icon, type IconName } from '../app/Icon';
import { Ico } from '../ui/Ico';
import { MOCK } from '../preview/mock';
import { db } from '../progress/db';
import { levelWords, sheruLevel, sheruRating } from '../engine/bots';
import { useSelfRating } from '../rating/self';
import { TIME_CONTROLS } from '../live/game';
import { PlayNav } from './PlayNav';

const QUICK = [1, 2, 3, 4]; // 3+2, 5+3, 10+0, 15+10 in TIME_CONTROLS

/** Play: Sheru, a friend by link, a quick match, then everything else about games. */
export default function Play() {
  const { t } = useTranslation();
  const [tc, setTc] = useState(3);
  const games = useLiveQuery(() => db.games.count(), []) ?? 0;
  const self = useSelfRating();
  const level = sheruLevel(self.rating);
  const label = (i: number) => `${TIME_CONTROLS[i].base / 60}+${TIME_CONTROLS[i].inc}`;
  const rows: [string, IconName, string, string][] = [
    ['/play/games', 'patang', t('dg.title'), t('dg.sub')],
    ['/play/races', 'diya', t('race.title0'), t('race.sub')],
    ['/play/otb', 'board', t('otb.title'), t('otb.sub')],
    ['/play/leaderboard', 'stamp', t('lb.title'), t('lb.sub')],
    ['/play/history', 'kitaab', t('play.history'), games ? t('play.history.sub', { count: games }) : t('play.history.none')],
  ];
  return (
    <section className="page" aria-labelledby="screen-title">
      <h1 id="screen-title" className="sr-only">{t('play.title')}</h1>
      <PlayNav at="play" />
      <div className="two-up pl-two">
        <div className="stack">
          <Link className="card row-between pl-card" to="/play/game">
            <span className="pl-in">
              <img className="sheru-av" src="/art/sheru-avatar.png" alt="" width="48" height="48" />
              <span className="td-body"><strong className="h3">{t('pl.sheru')}</strong><span className="muted small">{t('pl.sheru.level', { n: level, rating: sheruRating(level) })}</span></span>
            </span>
            <span className="btn compact">{t('pl.go')}</span>
          </Link>
          <Link className="card row-between pl-card" to="/play/friend">
            <span className="pl-in">
              <Icon name="person" size={40} />
              <span className="td-body"><strong className="h3">{t('pl.invite')}</strong><span className="muted small">{t('pl.invite.sub')}</span></span>
            </span>
            <span className="chev" aria-hidden="true">›</span>
          </Link>
          <section style={{ display: 'grid', gap: 8 }}>
            <h2 style={{ margin: 0 }}>{t('pl.quick')}</h2>
            <div className="qm" role="group" aria-label={t('live.time')}>
              {QUICK.map((i) => <button key={i} type="button" className="seg" aria-pressed={tc === i} onClick={() => setTc(i)}>{label(i)}</button>)}
            </div>
            <div className="row-between"><span className="muted tiny">{t('online.sub')}</span><Link className="small" to="/play/online">{t('pl.custom')}</Link></div>
            <Link className="btn btn-ico" to={`/play/online?tc=${tc}&go=1`}><Ico name="search" /><span>{t('pl.find', { tc: label(tc) })}</span></Link>
          </section>
        </div>
        <div className="stack">
          <div className="panel">
            {rows.map(([to, icon, title, sub]) => (
              <Link key={to} className="panel-row" to={to}><Icon name={icon} size={28} /><span className="grow"><strong>{title}</strong><span className="muted small">{sub}</span></span><span className="chev" aria-hidden="true">›</span></Link>
            ))}
          </div>
          <h2 style={{ margin: 0 }}>{t('play.bots')}</h2>
          <div className="panel">
            {MOCK.bots.map((b) => (
              <Link key={b.id} className="panel-row" to={`/play/game?bot=${b.id}`}>
                <Icon name="ghoda" size={28} />
                <span className="grow"><strong>{t(`bot.${b.id}`)} <span className="muted small num">{b.rating}</span></strong><span className="muted small">{t(`bot.level.${levelWords(b.rating)}`)} · {t(`bot.${b.id}.style`)}</span></span>
                <span className="chev" aria-hidden="true">›</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
