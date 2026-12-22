import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../progress/db';
import { Icon } from '../app/Icon';
import { Scribble } from '../ui/Scribble';
import { LEVELS } from '../content/levels';
import { loadPath } from '../progress/facts';
import { currentUnitId } from '../progress/unlocks';
import { today as todayDate } from '../progress/clock';
import { useProfile } from '../profile/profile';
import { useStats } from '../progress/useStats';
import { Sheru } from '../ui/Sheru';
import { dueCount } from '../review/queue';
import { useSelfRating } from '../rating/self';
import { usePuzzleStats } from '../puzzles/rating';

const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;

/** Today: the daily plan. A step counts as done from what you really did today (lessons, puzzles). */
export default function Today() {
  const { t } = useTranslation();
  const profile = useProfile();
  const self = useSelfRating();
  const platform = usePuzzleStats()?.rating;
  const stats = useStats();
  const path = useLiveQuery(loadPath, []);
  const units = LEVELS.flatMap((l) => l.units);
  const unitId = (path && currentUnitId(units, path.statuses, path.startLevel)) ?? units[0].id;
  const day = useLiveQuery(() => db.daily.get(todayDate()), []);
  const due = useLiveQuery(dueCount, []) ?? 0;
  // A game counts from local midnight; the games table stores UTC times.
  const gamesToday = useLiveQuery(() => db.games.where('at').aboveOrEqual(new Date(`${todayDate()}T00:00:00`).toISOString()).count(), []) ?? 0;
  // The review step shows only when something is due, or was reviewed today.
  const plan = [
    ...(due > 0 || (day?.reviews ?? 0) > 0 ? [{ id: 'warm', to: '/train/review', min: 3, done: due === 0 }] : []),
    { id: 'skill', to: '/learn', min: 4, done: (day?.lessons ?? 0) > 0 },
    { id: 'apply', to: '/train/puzzle', min: 5, done: (day?.puzzles ?? 0) > 0 },
    { id: 'game', to: '/play/game', min: 10, done: gamesToday > 0 },
  ];
  const next = plan.find((p) => !p.done);
  const doneMin = plan.filter((p) => p.done).reduce((n, p) => n + p.min, 0);
  const totalMin = plan.reduce((n, p) => n + p.min, 0);

  return (
    <section className="page today" aria-labelledby="screen-title">
      <div className="page-head">
        <div className="head-row">
          <Sheru pose={day?.goalMet ? 'cheer' : stats.streak > 0 && !stats.week[stats.todayIndex] ? 'worried' : 'happy'} size={64} />
          <div>
          <p className="eyebrow">{(profile.name ? t('today.greeting', { name: profile.name }) : t('today.hello'))}</p>
          <h1 id="screen-title" className="display">{t('today.title')}</h1>
          <Scribble />
          <p className="muted">{t('today.minutes', { done: doneMin, total: totalMin })}</p>
          {stats.streak > 0 && !stats.week[stats.todayIndex] && <p className="muted small">{t('today.streakRisk')}</p>}
          </div>
        </div>
        <Link className="btn head-cta" to={next?.to ?? '/learn'}>{next?.id === 'warm' ? t('today.reviewCta', { n: due }) : t('today.continue', { skill: t(`unit.${unitId}.title`) })}</Link>
      </div>

      <div className="today-grid">
        <div className="cell cell-week">
          <h2>{t('today.thisWeek')}</h2>
          <div className="card postcard">
            <Link className="streak-line" to="/me/streak"><Icon name="diya" size={30} width={3.4} draw /><b>{t('today.streak', { count: stats.streak })}</b></Link>
            <ol className="week" aria-label={t('today.thisWeek')}>
              {DAYS.map((d, i) => (
                <li key={d} className={`${stats.week[i] ? 'done' : ''}${i === stats.todayIndex ? ' today' : ''}`}>
                  <span className="dot" aria-hidden="true">{stats.week[i] ? '✓' : ''}</span>
                  <span className="eyebrow">{t(`day.${d}`)}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div className="cell cell-plan">
          <h2>{t('today.steps')}</h2>
          <ol className="plan panel">
            {plan.map((p, i) => (
              <li key={p.id} className={p.done ? 'done' : p === next ? 'next' : ''}>
                <span className="plan-no">{p.done ? '✓' : String(i + 1).padStart(2, '0')}</span>
                <span className="plan-body">
                  <strong><Link className="plan-link" to={p.to}>{t(`today.plan.${p.id}`)}</Link></strong>
                  <span className="muted small">{t(p.id === 'warm' && p.done ? 'today.plan.warm.done' : `today.plan.${p.id}.sub`, { n: due })}</span>
                </span>
                <span className="plan-min">{t('common.min', { n: p.min })}</span>
              </li>
            ))}
          </ol>
          {!next && (
            <div className="card enough" role="status">
              <Sheru pose="cheer" size={56} />
              <p><strong>{t('today.enough.title')}</strong><span className="muted small block">{t('today.enough.body', { skill: t(`unit.${unitId}.title`) })}</span></p>
            </div>
          )}
        </div>

        <div className="cell cell-level">
          <h2>{t('today.rating.title')}</h2>
          <div className="card stack">
            <div className="row-between">
              <div>
                <p className="muted small">{t('today.rating.yours', { site: t(`start.site.${self.site}`) })}</p>
                <p className="rating-mid">{self.rating}</p>
              </div>
              <div className="right">
                <p className="muted small">{t('today.rating.platform')}</p>
                <p className="rating-mid">{platform ?? '…'}</p>
              </div>
            </div>
            <p className="muted small">{t('today.rating.level', { n: self.level })}</p>
            <Link className="btn secondary compact" to="/start">{self.set ? t('today.rating.change') : t('today.rating.cta')}</Link>
          </div>
        </div>

        <div className="cell cell-more">
          <h2>{t('today.more')}</h2>
          <div className="panel more-panel">
            <Link className="panel-row" to="/play/review">
              <Icon name="board" size={36} />
              <span className="grow">
                <strong>{t('today.review.title')}</strong>
                <span className="muted small block">{t('today.review.sub')}</span>
              </span>
            </Link>
            <Link className="panel-row" to="/play/game">
              <Icon name="kamal" size={36} />
              <span className="grow">
                <strong>{t('today.warm.title')}</strong>
                <span className="muted small block">{t('today.warm.sub')}</span>
              </span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
