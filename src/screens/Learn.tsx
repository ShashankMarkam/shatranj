import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Icon } from '../app/Icon';
import { Scribble } from '../ui/Scribble';
import { Segmented } from '../ui/Segmented';
import { useCoach, useReading } from '../coach/useCoach';
import { CoachToday } from './CoachToday';
import { CoachReport } from './CoachReport';
import { Course } from './Course';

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
  const tabs = (
    <>
      <h1 id="screen-title" className="side-title"><Icon name="kitaab" size={28} /><span>{t('tab.learn')}<Scribble /></span></h1>
      <div className="learn-tabs"><Segmented<Tab> swipe label={t('tab.learn')} value={tab} onChange={go} options={TABS.map((x) => ({ value: x, label: t(`coach.tab.${x}`) }))} /></div>
    </>
  );
  return (
    <section className="learn" aria-labelledby="screen-title">
      {tab === 'course' ? <Course tabs={tabs} /> : tab === 'report' ? <CoachReport tabs={tabs} coach={coach} reading={reading} /> : <CoachToday tabs={tabs} coach={coach} reading={reading} onCourse={() => go('course')} />}
    </section>
  );
}
