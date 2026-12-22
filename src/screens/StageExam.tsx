import { useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useLiveQuery } from 'dexie-react-hooks';
import { TopBack } from '../ui/TopBack';
import { Icon, type IconName } from '../app/Icon';
import { useSelfRating } from '../rating/self';
import { db } from '../progress/db';
import { updateSettings } from '../progress/settings';
import { MOCK } from '../preview/mock';
import { examNeeds, examPassed, readExamProgress, stageOf } from '../progress/stages';

/** Stage exam: three parts, each checked from what you really did on this device. */
export default function StageExam() {
  const { t } = useTranslation();
  const self = useSelfRating();
  const stage = stageOf(self.rating);
  const needs = examNeeds(stage);
  const [tick, setTick] = useState(0);
  const prog = useLiveQuery(() => readExamProgress(needs), [needs.botRating, needs.storm, tick, self.rating]);
  const passedAt = useLiveQuery(async () => (await db.settings.get('main'))?.stagePassed ?? 0, []) ?? 0;
  const name = t(`stage.${stage.key}`);
  const ready = !!prog && examPassed(needs, prog);
  const already = passedAt >= stage.id;
  const parts: { id: string; icon: IconName; to: string; title: string; sub: string; done: boolean; best: string }[] = [
    { id: 'storm', icon: 'patang', to: '/train/mode/storm', title: t('exam.storm'), sub: t('exam.storm.sub', { n: needs.storm }), done: !!prog && prog.storm >= needs.storm, best: t('exam.best', { n: prog?.storm ?? 0 }) },
    { id: 'calc', icon: 'eye', to: '/train/calculation', title: t('exam.calc'), sub: t('exam.calc.sub', { n: needs.calc }), done: !!prog && prog.calc >= needs.calc, best: t('exam.best', { n: prog?.calc ?? 0 }) },
    { id: 'bot', icon: 'ghoda', to: `/play/game?bot=${botId(needs.botRating)}`, title: t('exam.bot'), sub: t('exam.bot.sub', { rating: needs.botRating }), done: !!prog?.botWin, best: prog?.botWin ? t('exam.won') : t('exam.notYet') },
  ];
  if (stage.id === 6) return <div className="stack"><TopBack to="/me/path" title={t('exam.title')} /><p>{t('exam.top')}</p></div>;
  return (
    <div className="stack">
      <TopBack to="/me/path" title={t('exam.title')} />
      <p className="eyebrow">{t('exam.for', { name })}</p>
      <h2>{t('exam.head', { name })}</h2>
      <p className="muted">{t('exam.intro')}</p>
      <div className="panel">
        {parts.map((p) => (
          <Link key={p.id} className="panel-row" to={p.to}>
            <Icon name={p.icon} size={36} />
            <span className="grow">
              <strong>{p.title}</strong>
              <span className="muted small block">{p.sub}</span>
              <span className="muted small block">{p.best}</span>
            </span>
            {p.done ? <span className="count-chip" aria-label={t('exam.done')}>✓</span> : <span aria-hidden="true">›</span>}
          </Link>
        ))}
      </div>
      <p className="muted small">{t('exam.early')}</p>
      <div className="lesson-foot">
        {already
          ? <p role="status"><strong>{t('exam.passed', { name })}</strong></p>
          : <button type="button" className="btn" disabled={!ready} onClick={() => { void updateSettings({ stagePassed: stage.id }).then(() => setTick((n) => n + 1)); }}>{ready ? t('exam.pass', { name }) : t('exam.locked')}</button>}
        <Link className="btn secondary" to="/me/path">{t('exam.back')}</Link>
      </div>
    </div>
  );
}

const botId = (rating: number) => MOCK.bots.find((b) => b.rating === rating)?.id ?? MOCK.bots[1].id;
