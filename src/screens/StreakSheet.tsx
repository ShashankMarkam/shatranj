import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { TopBack } from '../ui/TopBack';
import { Ico } from '../ui/Ico';
import { Icon } from '../app/Icon';
import { GoalStat } from '../app/Stats';
import { MAX_GUIDED_LEVEL } from '../content/levels';
import { useSelfRating } from '../rating/self';
import { useStats } from '../progress/useStats';
import { StreakCalendar } from './StreakCalendar';
import { MAX_FREEZES } from '../progress/streak';

/** Streak: your run, a calendar of it, and how freezes work. Honest about what counts. */
export default function StreakSheet() {
  const { t } = useTranslation();
  const stats = useStats();
  const self = useSelfRating();
  return (
    <div className="pg streak-pg">
      <TopBack to="/" title={t('streak.title')} />
      <div className="sk-hero">
        <span className="td-ico"><Icon name="diya" size={44} width={3} draw /></span>
        <div>
          <h2 className="display">{t('today.streak', { count: stats.streak })}</h2>
          <p className="muted small">{t('streak.best', { count: stats.best })}</p>
        </div>
        <div className="sk-goal"><span className="muted small">{t('me.goal')}</span><GoalStat /></div>
      </div>
      <StreakCalendar />
      <div className="panel">
        <div className="panel-row"><span className="grow"><strong>{t('streak.freeze', { n: stats.freezes, max: MAX_FREEZES })}</strong><span className="muted small">{t('streak.freezeInfo')}</span></span></div>
        <div className="panel-row"><span className="small">{t('streak.counts')}</span></div>
      </div>
      <Link className="btn btn-ico" to={self.level > MAX_GUIDED_LEVEL ? `/train/level/${self.level}` : '/learn'}><Ico name="next" /><span>{t('streak.go')}</span></Link>
    </div>
  );
}
