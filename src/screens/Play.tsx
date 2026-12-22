import { useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Icon } from '../app/Icon';
import { Scribble } from '../ui/Scribble';
import { Segmented } from '../ui/Segmented';
import { MOCK } from '../preview/mock';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../progress/db';
import { missedCount } from '../puzzles/missed';
import { levelWords } from '../engine/bots';

type Control = '5+3' | '10+5' | '15+10';

/** Play: bots, online play, friends and your games. */
export default function Play() {
  const { t } = useTranslation();
  const [control, setControl] = useState<Control>('10+5');
  const games = useLiveQuery(() => db.games.count(), []) ?? 0;
  const missed = useLiveQuery(missedCount, []) ?? 0;
  return (
    <section className="page" aria-labelledby="screen-title">
      <div className="page-head">
        <div>
          <p className="eyebrow">{t('play.eyebrow')}</p>
          <h1 id="screen-title" className="display">{t('play.title')}</h1>
          <Scribble />
        </div>
      </div>

      <div className="rows">
        <div className="cell r1c1">
          <h2>{t('play.bots')}</h2>
          <div className="panel">
            <div className="panel-row">
              <Segmented
                label={t('play.control')}
                value={control}
                onChange={setControl}
                options={(['5+3', '10+5', '15+10'] as const).map((c) => ({ value: c, label: c }))}
              />
            </div>
            {MOCK.bots.map((b) => (
              <Link key={b.id} className="panel-row" to={`/play/game?bot=${b.id}&tc=${encodeURIComponent(control)}`}>
                <span className="avatar" aria-hidden="true"><Icon name="ghoda" size={34} width={2.8} /></span>
                <span className="grow">
                  <strong>{t(`bot.${b.id}`)} <span className="muted small">{b.rating}</span></strong>
                  <span className="muted small block">{t(`bot.level.${levelWords(b.rating)}`)} · {t(`bot.${b.id}.style`)}</span>
                </span>
                <span className="go" aria-hidden="true">›</span>
              </Link>
            ))}
          </div>
        </div>

        <div className="cell r1c2">
          <h2>{t('play.yourGames')}</h2>
          <div className="panel">
            <Link className="panel-row" to="/play/history">
              <Icon name="kitaab" size={36} />
              <span className="grow">
                <strong>{t('play.history')}</strong>
                <span className="muted small block">{games ? t('play.history.sub', { count: games }) : t('play.history.none')}</span>
              </span>
              <span className="count-chip">{games}</span>
            </Link>
            <Link className="panel-row" to="/play/review">
              <Icon name="board" size={36} />
              <span className="grow">
                <strong>{t('play.review')}</strong>
                <span className="muted small block">{t('play.review.sub')}</span>
              </span>
              <span className="go" aria-hidden="true">›</span>
            </Link>
            <Link className="panel-row" to="/start">
              <Icon name="stamp" size={36} />
              <span className="grow">
                <strong>{t('play.connect')}</strong>
                <span className="muted small block">{t('play.connect.sub')}</span>
              </span>
              <span className="go" aria-hidden="true">›</span>
            </Link>
            <Link className="panel-row" to="/play/game">
              <Icon name="kamal" size={36} />
              <span className="grow">
                <strong>{t('today.warm.title')}</strong>
                <span className="muted small block">{t('today.warm.sub')}</span>
              </span>
              <span className="go" aria-hidden="true">›</span>
            </Link>
            <Link className="panel-row" to="/train/puzzle">
              <Icon name="goti" size={36} />
              <span className="grow">
                <strong>{t('train.missed')}</strong>
                <span className="muted small block">{missed ? t('train.missed.sub', { count: missed }) : t('train.missed.none')}</span>
              </span>
              <span className="go" aria-hidden="true">›</span>
            </Link>
            <Link className="panel-row" to="/play/online">
              <Icon name="patang" size={36} />
              <span className="grow">
                <strong>{t('online.title')}</strong>
                <span className="muted small block">{t('online.sub')}</span>
              </span>
              <span className="go" aria-hidden="true">›</span>
            </Link>
            <Link className="panel-row" to="/play/friends">
              <Icon name="person" size={36} />
              <span className="grow">
                <strong>{t('friends.title')}</strong>
                <span className="muted small block">{t('friends.sub')}</span>
              </span>
              <span className="go" aria-hidden="true">›</span>
            </Link>
            <Link className="panel-row" to="/play/leaderboard">
              <Icon name="stamp" size={36} />
              <span className="grow">
                <strong>{t('lb.title')}</strong>
                <span className="muted small block">{t('lb.sub')}</span>
              </span>
              <span className="go" aria-hidden="true">›</span>
            </Link>
            <Link className="panel-row" to="/play/games">
              <Icon name="patang" size={36} />
              <span className="grow">
                <strong>{t('mygames.title')}</strong>
                <span className="muted small block">{t('mygames.sub')}</span>
              </span>
              <span className="go" aria-hidden="true">›</span>
            </Link>
            <Link className="panel-row" to="/play/races">
              <Icon name="patang" size={36} />
              <span className="grow">
                <strong>{t('race.title0')}</strong>
                <span className="muted small block">{t('race.sub')}</span>
              </span>
              <span className="go" aria-hidden="true">›</span>
            </Link>
            <Link className="panel-row" to="/play/clubs">
              <Icon name="kamal" size={36} />
              <span className="grow">
                <strong>{t('club.title')}</strong>
                <span className="muted small block">{t('club.sub')}</span>
              </span>
              <span className="go" aria-hidden="true">›</span>
            </Link>
            <Link className="panel-row" to="/play/otb">
              <Icon name="board" size={36} />
              <span className="grow">
                <strong>{t('otb.title')}</strong>
                <span className="muted small block">{t('otb.sub')}</span>
              </span>
              <span className="go" aria-hidden="true">›</span>
            </Link>
            <Link className="panel-row" to="/play/import">
              <Icon name="kitaab" size={36} />
              <span className="grow">
                <strong>{t('gimport.title')}</strong>
                <span className="muted small block">{t('gimport.sub')}</span>
              </span>
              <span className="go" aria-hidden="true">›</span>
            </Link>
            <Link className="panel-row" to="/play/friend">
              <Icon name="chai" size={36} />
              <span className="grow">
                <strong>{t('play.friend')}</strong>
                <span className="muted small block">{t('play.friend.sub')}</span>
              </span>
              <span className="go" aria-hidden="true">›</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
