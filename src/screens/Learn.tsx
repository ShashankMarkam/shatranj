import { useEffect } from 'react';
import { FirstUseTip } from '../ui/FirstUseTip';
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
  const tab: Tab = TABS.find((x) => x === params.get('tab')) ?? 'today';
  const coach = useCoach();
  const reading = useReading();
  const go = (x: Tab) => { setParams(x === 'today' ? {} : { tab: x }, { replace: true }); };
  const today = useCoachToday(coach, reading, () => go('course'));
  const course = useCourse();
  const report = useCoachReport(coach, reading);
  const view = tab === 'course' ? course : tab === 'report' ? report : today;
  // one board for all three tabs: it stays put when you switch, and changes only when you look at another level
  const fen = (tab === 'course' && course.fen) || today.fen;
  const to = (tab === 'course' ? course.to : today.to) ?? course.to;
  useEffect(() => { document.querySelector('.learn .side-body')?.scrollTo(0, 0); }, [tab]);
  return (
    <section className="learn" aria-labelledby="screen-title">
      {tab === "report" ? <div className="pg learn-report-view"><h1 id="screen-title" className="side-title"><Icon name="cap" size={28}/>{t("tab.learn")}</h1><Segmented<Tab> swipe label={t("tab.learn")} value={tab} onChange={go} options={TABS.map(x=>({value:x,label:t(`coach.tab.${x}`)}))}/><FirstUseTip feature="report"/><div>{view.foot}</div>{view.body}</div> : <Stage
        fen={fen}
        flip={fen.split(' ')[1] === 'b'}
        to={to}
        label={tab === 'course' ? course.label : today.label}
        head={<>
          <h1 id="screen-title" className="side-title"><Icon name="cap" size={28} /><span>{t('tab.learn')}<Scribble /></span></h1>
          <div className="learn-tabs"><Segmented<Tab> swipe label={t('tab.learn')} value={tab} onChange={go} options={TABS.map((x) => ({ value: x, label: t(`coach.tab.${x}`) }))} /></div>
          {tab === 'course' && course.head}
        </>}
        foot={view.foot}
      >
        {view.body}
      </Stage>}
      {tab === 'course' && course.sheets}
    </section>
  );
}
