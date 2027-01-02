import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Icon } from '../app/Icon';
import { Scribble } from '../ui/Scribble';
import { Segmented } from '../ui/Segmented';
import { useCoach, useReading } from '../coach/useCoach';
import { Stage } from '../ui/Stage';
import { useCoachToday } from './CoachToday';
import { useCoachReport } from './CoachReport';
import { useCourse } from './Course';

const TABS = ['today', 'course', 'report'] as const;
type Tab = (typeof TABS)[number];

/** Learn: today's session with your coach, the whole course, and what your own games say about you. */
export default function Learn() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const [tab, setTab] = useState<Tab>(TABS.find((x) => x === params.get('tab')) ?? 'today');
  const coach = useCoach();
  const reading = useReading();
  const go = (x: Tab) => { setTab(x); setParams(x === 'today' ? {} : { tab: x }, { replace: true }); };
  const today = useCoachToday(coach, reading, () => go('course'));
  const course = useCourse();
  const report = useCoachReport(coach, reading);
  const view = tab === 'course' ? course : tab === 'report' ? report : today;
  useEffect(() => { document.querySelector('.learn .side-body')?.scrollTo(0, 0); }, [tab]);
  return (
    <section className="learn" aria-labelledby="screen-title">
      <Stage
        solo
        head={<>
          <h1 id="screen-title" className="side-title"><Icon name="cap" size={28} /><span>{t('tab.learn')}<Scribble /></span></h1>
          <div className="learn-tabs"><Segmented<Tab> swipe label={t('tab.learn')} value={tab} onChange={go} options={TABS.map((x) => ({ value: x, label: t(`coach.tab.${x}`) }))} /></div>
          {tab === 'course' && course.head}
        </>}
        foot={view.foot}
      >
        {view.body}
      </Stage>
      {tab === 'course' && course.sheets}
    </section>
  );
}
