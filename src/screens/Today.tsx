import { Link } from 'react-router';
import { loadSkills, nextFocus } from '../progress/skills';
import { useTranslation } from 'react-i18next';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../progress/db';
import { LEVELS, MAX_GUIDED_LEVEL } from '../content/levels';
import { loadPath } from '../progress/facts';
import { currentUnitId } from '../progress/unlocks';
import { today as todayDate } from '../progress/clock';
import { useProfile } from '../profile/profile';
import { useStats } from '../progress/useStats';
import { dueCount } from '../review/queue';
import { useSelfRating } from '../rating/self';
import { stageOf } from '../progress/stages';
import { Icon } from '../app/Icon';
import { useOnline } from '../ui/useOnline';

const CHECK = <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg>;

/** Today (canvas W02): the plan for the day as one card, then your streak and your path. A step counts from what you really did today. */
export default function Today() {
  const { t } = useTranslation();
  const skills = useLiveQuery(loadSkills, []);
  const focus = skills && nextFocus(skills);
  const profile = useProfile();
  const self = useSelfRating();
  const stats = useStats();
  const online = useOnline();
  const path = useLiveQuery(loadPath, []);
  const units = LEVELS.flatMap((l) => l.units);
  const unitId = (path && currentUnitId(units, path.statuses, path.startLevel)) ?? units[0].id;
  const day = useLiveQuery(() => db.daily.get(todayDate()), []);
  const due = useLiveQuery(dueCount, []) ?? 0;
  // A game counts from local midnight; the games table stores UTC times.
  const gamesToday = useLiveQuery(() => db.games.where('at').aboveOrEqual(new Date(`${todayDate()}T00:00:00`).toISOString()).count(), []) ?? 0;
  // Past the guided lessons the day is built on puzzles at your own level, not on lesson units.
  const beyond = self.level > MAX_GUIDED_LEVEL;
  const plan = [
    ...(due > 0 || (day?.reviews ?? 0) > 0 ? [{ id: 'warm', to: '/train/review', min: 3, done: due === 0, offline: true }] : []),
    ...(beyond
      ? [{ id: 'level', to: `/train/level/${self.level}`, min: 10, done: (day?.puzzles ?? 0) >= 5, offline: true }] // five puzzles, as the streak counts it
      : [
          { id: 'skill', to: '/learn', min: 4, done: (day?.lessons ?? 0) > 0, offline: true },
          { id: 'apply', to: '/train/puzzle', min: 5, done: (day?.puzzles ?? 0) > 0, offline: true },
        ]),
    { id: 'game', to: '/play/game', min: 10, done: gamesToday > 0, offline: true },
  ];
  const next = plan.find((p) => !p.done);
  const totalMin = plan.reduce((n, p) => n + p.min, 0);
  const stage = stageOf(self.rating);
  const skill = beyond && focus ? t(`sk.${focus.id}`) : t(`unit.${unitId}.title`);

  if (!next && plan.some((p) => p.done)) {
    // Day complete (canvas DoneForToday)
    return (
      <section className="cv" style={{ padding: '4px 16px 0', gap: 12, textAlign: 'center', alignItems: 'center' }} aria-labelledby="screen-title">
        <p className="eyebrow">{t('td.dayComplete')}</p>
        <img className="sheru-av" src="/art/sheru-avatar.png" alt="" style={{ width: 72, height: 72 }} />
        <h1 id="screen-title" className="display" style={{ fontSize: 28, lineHeight: 1.1 }}>{t('today.enough.title')}</h1>
        <p className="muted" style={{ margin: 0 }}>{t('td.learned', { skill })}</p>
        <div className="panel" style={{ width: '100%', textAlign: 'left' }}>
          {(day?.lessons ?? 0) > 0 && <div className="td-done"><span className="plan-no done">✓</span><span className="grow">{t('td.lessonDone', { count: day?.lessons ?? 0 })}</span></div>}
          {(day?.reviews ?? 0) > 0 && <div className="td-done"><span className="plan-no done">✓</span><span className="grow">{t('td.cards', { count: day?.reviews ?? 0 })}</span></div>}
          {(day?.puzzles ?? 0) > 0 && <div className="td-done"><span className="plan-no done">✓</span><span className="grow">{t('td.puzzles', { count: day?.puzzles ?? 0 })}</span></div>}
          {gamesToday > 0 && <div className="td-done"><span className="plan-no done">✓</span><span className="grow">{t('td.games', { count: gamesToday })}</span></div>}
        </div>
        <p className="small" style={{ margin: 0 }}>{due > 0 ? t('td.tomorrowDue', { count: due }) : t('td.tomorrow')}</p>
        <div className="stack cv-foot" style={{ marginTop: 'auto', width: '100%' }}>
          <Link className="btn btn-ico" to="/learn"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg><span>{t('td.doneBtn')}</span></Link>
          <Link className="btn secondary btn-ico" to="/train/puzzle"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14" /><path d="M12 5v14" /></svg><span>{t('td.onePuzzle')}</span></Link>
        </div>
      </section>
    );
  }

  return (
    <section className="page today td" aria-labelledby="screen-title">
      {!online && (
        <p className="td-offline" role="status">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m2 2 20 20" /><path d="M8.5 16.5a5 5 0 0 1 7 0" /><path d="M2 8.8a15 15 0 0 1 4.2-2.6" /><path d="M10.7 5.1A15 15 0 0 1 22 8.8" /><path d="M5 12.9a10 10 0 0 1 5.2-2.7" /><path d="M13.8 10.2a10 10 0 0 1 5.2 2.7" /><path d="M12 20h.01" /></svg>
          {t('td.offline')}
        </p>
      )}
      <div className="td-head">
        <img className="sheru-av" src="/art/sheru-avatar.png" alt="" style={{ width: 72, height: 72 }} />
        <div style={{ display: 'grid', gap: 4 }}>
          <p className="eyebrow">{profile.name ? t('today.greeting', { name: profile.name }) : t('today.hello')}</p>
          <h1 id="screen-title" className="display" style={{ fontSize: 28, lineHeight: 1.1 }}>{t('td.title', { n: totalMin })}</h1>
          <p className="muted small" style={{ margin: 0 }}>{t('td.skill', { skill })}</p>
        </div>
      </div>
      <div className="td-plan">
        {plan.map((p, i) => {
          const cls = p.done ? 'done' : p === next ? 'now' : '';
          return (
            <Link key={p.id} className={`td-row ${cls}`} to={p.to}>
              <span className="td-no">{p.done ? CHECK : i + 1}</span>
              <span className="td-body">
                <strong>{t(p.id === 'warm' ? 'td.review' : `today.plan.${p.id}`, { count: due })}</strong>
                <span className={`small ${p.done ? 'td-ok' : 'muted'}`}>
                  {p.done ? t('td.doneMin', { n: p.min }) : !online && p.offline ? t('td.saved') : t(p.id === 'warm' ? 'td.review.sub' : `today.plan.${p.id}.sub`)}
                </span>
              </span>
              <span className="num td-pill">{p.done ? t('td.done') : t('common.min', { n: p.min })}</span>
            </Link>
          );
        })}
      </div>
      <Link className="btn btn-ico" to={next?.to ?? '/learn'}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></svg>
        <span>{next?.id === 'warm' ? t('today.reviewCta', { n: due }) : beyond && next ? t('today.go', { what: t(`today.plan.${next.id}`) }) : t('today.continue', { skill })}</span>
      </Link>
      <aside className="td-aside">
      <Link className="td-card" to="/me/streak">
        <span className="td-ico"><Icon name="diya" size={26} width={3.2} /></span>
        <span className="td-body">
          <strong style={{ fontSize: 17 }}>{t('today.streak', { count: stats.streak })}</strong>
          <span className="muted small">{stats.streak > 0 && !stats.week[stats.todayIndex] ? t('today.streakRisk') : t('td.freezes', { count: stats.freezes })}</span>
        </span>
        <span className="chev" aria-hidden="true">›</span>
      </Link>
      <Link className="td-card" to="/me/path">
        <span className="td-body">
          <span className="muted small">{t('td.path')}</span>
          <span><strong style={{ fontSize: 17 }}>{t('plan1.stage', { n: stage.id, name: t(`stage.${stage.key}`) })}</strong></span>
        </span>
        <span className="chev" aria-hidden="true">›</span>
      </Link>
        <Link className="td-card td-wide" to="/me/week"><span className="td-body"><span className="muted small">{t('me.c.week')}</span><strong style={{ fontSize: 17 }}>{t('me.c.week.v')}</strong></span><span className="chev" aria-hidden="true">›</span></Link>
        {focus && <Link className="td-card td-wide" to="/me/skills"><span className="td-body"><span className="muted small">{t('sk.next')}</span><strong style={{ fontSize: 17 }}>{t(`sk.${focus.id}`)}{focus.pct !== null && ` · ${focus.pct}%`}</strong></span><span className="chev" aria-hidden="true">›</span></Link>}
      </aside>
    </section>
  );
}
