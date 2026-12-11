import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../progress/db';
import { Icon } from '../app/Icon';
import { PreviewTag } from '../ui/PreviewTag';
import { Scribble } from '../ui/Scribble';
import { MOCK } from '../preview/mock';
import { useProfile } from '../profile/profile';
import { useStats } from '../progress/useStats';

const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;

/** Today: the daily plan. Placeholder data until progress and the planner are built. */
export default function Today() {
  const { t } = useTranslation();
  const profile = useProfile();
  const rating = useLiveQuery(() => db.rating.get('main'), []);
  const stats = useStats();
  const next = MOCK.plan.find((p) => !p.done);
  const doneMin = MOCK.plan.filter((p) => p.done).reduce((n, p) => n + p.min, 0);
  const totalMin = MOCK.plan.reduce((n, p) => n + p.min, 0);

  return (
    <section className="page today" aria-labelledby="screen-title">
      <div className="page-head">
        <div>
          <p className="eyebrow">{(profile.name ? t('today.greeting', { name: profile.name }) : t('today.hello'))} <PreviewTag /></p>
          <h1 id="screen-title" className="display">{t('today.title')}</h1>
          <Scribble />
          <p className="muted">{t('today.minutes', { done: doneMin, total: totalMin })}</p>
        </div>
        <Link className="btn head-cta" to="/learn">{t('today.continue', { skill: t('unit.L3-U01.title') })}</Link>
      </div>

      <div className="today-grid">
        <div className="cell cell-week">
          <h2>{t('today.thisWeek')}</h2>
          <div className="card postcard">
            <span className="streak-line"><Icon name="diya" size={30} width={3.4} draw /><b>{t('today.streak', { count: stats.streak })}</b></span>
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
            {MOCK.plan.map((p, i) => (
              <li key={p.id} className={p.done ? 'done' : p === next ? 'next' : ''}>
                <span className="plan-no">{p.done ? '✓' : String(i + 1).padStart(2, '0')}</span>
                <span className="plan-body">
                  <strong>{t(`today.plan.${p.id}`)}</strong>
                  <span className="muted small">{t(`today.plan.${p.id}.sub`)}</span>
                </span>
                <span className="plan-min">{t('common.min', { n: p.min })}</span>
              </li>
            ))}
          </ol>
        </div>

        <div className="cell cell-level">
          <h2>{t('today.rating.title')}</h2>
          {rating ? (
            <div className="card row-between">
              <div>
                <p className="muted small">{t(`site.${rating.site}`)} · {rating.username}</p>
                <p className="rating-mid">{rating.used ? rating[rating.used]?.rating : t('rating.none')}</p>
              </div>
              <div className="right">
                <p className="muted small">{t('today.rating.level')}</p>
                <p className="level-chip">{rating.mappedLevel}</p>
              </div>
            </div>
          ) : (
            <Link className="card teaser" to="/start">
              <Icon name="stamp" size={36} />
              <span><strong>{t('today.rating.cta')}</strong><span className="muted small block">{t('today.rating.ctaSub')}</span></span>
            </Link>
          )}
        </div>

        <div className="cell cell-more">
          <h2>{t('today.more')}</h2>
          <div className="panel more-panel">
            <Link className="panel-row" to="/play/review">
              <Icon name="board" size={36} />
              <span className="grow">
                <strong>{t('today.review.title')} <PreviewTag /></strong>
                <span className="muted small block">{t('today.review.sub')}</span>
              </span>
            </Link>
            <Link className="panel-row" to="/play/game">
              <Icon name="kamal" size={36} />
              <span className="grow">
                <strong>{t('today.warm.title')} <PreviewTag /></strong>
                <span className="muted small block">{t('today.warm.sub')}</span>
              </span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
