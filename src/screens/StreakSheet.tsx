import { useTranslation } from 'react-i18next';
import { TopBack } from '../ui/TopBack';
import { Icon } from '../app/Icon';
import { useStats } from '../progress/useStats';
import { MAX_FREEZES } from '../progress/streak';

const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;

/** Streak: your run, this week, and how freezes work. Honest about what counts. */
export default function StreakSheet() {
  const { t } = useTranslation();
  const stats = useStats();
  return (
    <div className="stack">
      <TopBack to="/me" title={t('streak.title')} />
      <div className="card postcard stack">
        <span className="streak-line"><Icon name="diya" size={30} width={3.4} draw /><b>{t('today.streak', { count: stats.streak })}</b></span>
        <p className="muted">{t('streak.best', { n: stats.best })}</p>
        <ol className="week" aria-label={t('today.thisWeek')}>
          {DAYS.map((d, i) => (
            <li key={d} className={`${stats.week[i] ? 'done' : ''}${i === stats.todayIndex ? ' today' : ''}`}>
              <span className="dot" aria-hidden="true">{stats.week[i] ? '✓' : ''}</span>
              <span className="eyebrow">{t(`day.${d}`)}</span>
            </li>
          ))}
        </ol>
      </div>
      <div className="card stack">
        <h2>{t('streak.freeze', { n: stats.freezes, max: MAX_FREEZES })}</h2>
        <p className="muted">{t('streak.freezeInfo')}</p>
      </div>
      <p className="muted small">{t('streak.counts')}</p>
      <p className="muted small">{t('streak.kind')}</p>
    </div>
  );
}
