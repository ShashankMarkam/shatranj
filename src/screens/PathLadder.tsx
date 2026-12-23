import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useLiveQuery } from 'dexie-react-hooks';
import { TopBack } from '../ui/TopBack';
import { Icon, type IconName } from '../app/Icon';
import { Ico } from '../ui/Ico';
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
    <div className="pg">
      <TopBack to="/me" title={t('path.title')} />
      <h2 className="display" style={{ fontSize: 24 }}>{t('path.head')}</h2>
      <p className="muted small">{t('path.intro')}</p>
      <div className="panel p2">
        {STAGES.map((s) => {
          const done = s.id < here.id || s.id <= passed;
          const range = s.id === 1 ? t('stage.range.first', { hi: s.hi }) : s.id === 6 ? t('stage.range.last', { lo: s.lo }) : t('stage.range', { lo: s.lo, hi: s.hi });
          const isHere = s.id === here.id;
          const body = (
            <>
              <Icon name={ICON[s.key]} size={36} />
              <span className="grow"><strong>{s.id} · {t(`stage.${s.key}`)}</strong><span className="muted tiny">{range}</span></span>
              <span className={isHere && !done ? 'badge brand' : 'badge'}>{done ? t('path.passed') : isHere ? t('path.here') : t(`path.time.${s.id}`)}</span>
            </>
          );
          return isHere && s.id < 6
            ? <Link key={s.id} className="panel-row is-here" style={{ minHeight: 54 }} aria-current="step" to="/me/path/exam">{body}</Link>
            : <div key={s.id} className={`panel-row${isHere ? ' is-here' : ''}`} style={{ minHeight: 54 }}>{body}</div>;
        })}
      </div>
      <p className="muted tiny">{t('path.note')}</p>
      {here.id < 6 && <div className="pg-foot"><Link className="btn btn-ico" to="/me/path/exam"><Ico name="medal" /><span>{t('path.exam', { name: t(`stage.${here.key}`) })}</span></Link></div>}
    </div>
  );
}
