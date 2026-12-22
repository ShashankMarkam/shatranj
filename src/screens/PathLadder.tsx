import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useLiveQuery } from 'dexie-react-hooks';
import { TopBack } from '../ui/TopBack';
import { Icon, type IconName } from '../app/Icon';
import { db } from '../progress/db';
import { useSelfRating } from '../rating/self';
import { STAGES, stageOf } from '../progress/stages';

const ICON: Record<string, IconName> = { knight: 'ghoda', bishop: 'bishop', rook: 'rook', queen: 'crown', king: 'shield', master: 'kalash' };

/** The Path: six stages by rating. Passing a stage exam is what marks a stage as passed. */
export default function PathLadder() {
  const { t } = useTranslation();
  const self = useSelfRating();
  const passed = useLiveQuery(async () => (await db.settings.get('main'))?.stagePassed ?? 0, []) ?? 0;
  const here = stageOf(self.rating);
  return (
    <div className="stack">
      <TopBack to="/me" title={t('path.title')} />
      <p className="muted">{t('path.intro')}</p>
      <div className="panel">
        {STAGES.map((s) => {
          const done = s.id < here.id || s.id <= passed;
          const range = s.id === 1 ? t('stage.range.first', { hi: s.hi }) : s.id === 6 ? t('stage.range.last', { lo: s.lo }) : t('stage.range', { lo: s.lo, hi: s.hi });
          return (
            <div key={s.id} className={`panel-row${s.id === here.id ? ' is-here' : ''}`} aria-current={s.id === here.id ? 'step' : undefined}>
              <Icon name={ICON[s.key]} size={36} />
              <span className="grow">
                <strong>{s.id} · {t(`stage.${s.key}`)}</strong>
                <span className="muted small block">{range}</span>
              </span>
              <span className={done || s.id === here.id ? 'count-chip' : 'muted small'}>
                {done ? `✓ ${t('path.passed')}` : s.id === here.id ? t('path.here') : t(`path.time.${s.id}`)}
              </span>
            </div>
          );
        })}
      </div>
      {here.id < 6 && <Link className="btn" to="/me/path/exam">{t('path.exam', { name: t(`stage.${here.key}`) })}</Link>}
      <p className="muted small">{t('path.note')}</p>
    </div>
  );
}
