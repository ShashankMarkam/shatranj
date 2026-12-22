import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { TopBack } from '../ui/TopBack';
import { Ico } from '../ui/Ico';
import { Icon } from '../app/Icon';
import { MAX_GUIDED_LEVEL } from '../content/levels';
import { useSelfRating } from '../rating/self';
import { useStats } from '../progress/useStats';
import { MAX_FREEZES } from '../progress/streak';

const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;

/** Streak: your run, this week, and how freezes work. Honest about what counts. */
export default function StreakSheet() {
  const { t } = useTranslation();
  const stats = useStats();
  const self = useSelfRating();
  return (
    <div className="pg">
      <TopBack to="/" title={t('streak.title')} />
      <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
        <span className="td-ico" style={{ width: 56, height: 56 }}><Icon name="diya" size={32} width={3.2} draw /></span>
        <div style={{ display: 'grid', gap: 2 }}>
          <h2 className="display" style={{ fontSize: 24 }}>{t('today.streak', { count: stats.streak })}</h2>
          <p className="muted small">{t('streak.best', { n: stats.best })}</p>
        </div>
      </div>
      <ol className="sk-week" aria-label={t('today.thisWeek')}>
        {DAYS.map((d, i) => (
          <li key={d} className={`${stats.week[i] ? 'done' : ''}${i === stats.todayIndex ? ' today' : ''}`}>
            <span className="sk-dot">{stats.week[i] ? <><Ico name="check" size={18} /><span className="sr-only">{t('exam.done')}</span></> : i === stats.todayIndex ? <Icon name="diya" size={20} width={3.4} /> : null}</span>
            <span className="small muted">{t(`day.${d}`)}</span>
          </li>
        ))}
      </ol>
      <div className="panel">
        <div className="panel-row"><span className="grow"><strong>{t('streak.freeze', { n: stats.freezes, max: MAX_FREEZES })}</strong><span className="muted small">{t('streak.freezeInfo')}</span></span></div>
        <div className="panel-row"><span className="grow"><span className="small">{t('streak.counts')}</span></span></div>
      </div>
      <p className="muted small">{t('streak.kind')}</p>
      <div className="pg-foot"><Link className="btn btn-ico" to={self.level > MAX_GUIDED_LEVEL ? `/train/level/${self.level}` : '/learn'}><Ico name="next" /><span>{t('streak.go')}</span></Link></div>
    </div>
  );
}
