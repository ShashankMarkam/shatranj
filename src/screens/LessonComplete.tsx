import { Link, useLocation, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { nextLessonId } from '../content/loadLesson';
import type { LessonResult } from './Lesson';
import { Ico } from '../ui/Ico';
import { Finish } from '../ui/Finish';
import { StampArt } from '../stamps/StampArt';
import { findUnit } from '../content/levels';
import { putToUse } from '../coach/steps';

export default function LessonComplete() {
  const { t } = useTranslation();
  const { lessonId = '' } = useParams();
  const r = useLocation().state as LessonResult | null;
  const next = nextLessonId(lessonId);
  const use = r?.unitDone ? putToUse(r.unitDone) : null; // the unit is finished: now its idea in a real game
  const name = (unit: string) => t(findUnit(unit)?.titleKey ?? '');
  // only the biggest piece of news; the rest is on the path and in the stamp album
  const note = !r ? null
    : r.levelBadge ? t('screen.lessonComplete.levelBadge', { n: r.levelBadge })
    : r.unlocked ? t('screen.lessonComplete.unlocked', { name: name(r.unlocked) })
    : r.unitDone ? t('screen.lessonComplete.unitDone', { name: name(r.unitDone) })
    : r.goalJustMet ? t('screen.lessonComplete.goalMet')
    : r.mistakes > 0 ? t('screen.lessonComplete.mistakes', { count: r.mistakes }) : null;

  return (
    <Finish
      art={r?.newStamps?.length
        ? <div className="new-stamp-row">{r.newStamps.slice(0, 3).map((id, i) => <span key={id} className="new-stamp" style={{ ['--n' as string]: i }}><StampArt id={id} earned size={r.newStamps!.length > 1 ? 88 : 120} thump /></span>)}</div>
        : <StampArt id="end-lesson" earned size={120} thump />}
      title={t(r?.perfect ? 'screen.lessonComplete.perfect' : 'screen.lessonComplete.title')}
      big={r && <span className="xp">{t('screen.lessonComplete.xp', { xp: r.xp })}</span>}
      note={note}
      back={{ to: '/learn', label: t('screen.lessonComplete.backToPath') }}
    >
      {use ? <Link className="btn btn-ico" to={use.to}><Ico name="next" /><span>{t(use.label)}</span></Link>
        : next && <Link className="btn btn-ico" to={`/lesson/${next}`}><Ico name="next" /><span>{t('screen.lessonComplete.next')}</span></Link>}
    </Finish>
  );
}
