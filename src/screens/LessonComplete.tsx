import { Link, useLocation, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { nextLessonId } from '../content/loadLesson';
import type { LessonResult } from './Lesson';
import { Icon } from '../app/Icon';
import { StampArt } from '../stamps/StampArt';
import { findUnit } from '../content/levels';
import { Sheru } from '../ui/Sheru';

export default function LessonComplete() {
  const { t, i18n } = useTranslation();
  const { lessonId = '' } = useParams();
  const result = useLocation().state as LessonResult | null;
  const next = nextLessonId(lessonId);

  return (
    <section className="stack complete">
      <div className="stamp" aria-hidden="true"><Icon name="ghoda" size={60} width={2.6} draw /></div>
      <h1 className="center">{t('screen.lessonComplete.title')}</h1>
      {result && (
        <div className="card stack center">
          <p className="xp-big">{t('screen.lessonComplete.xp', { xp: result.xp })}</p>
          {result.perfect && <p>⭐ {t('screen.lessonComplete.perfect')}</p>}
          <p className="muted">{t('screen.lessonComplete.mistakes', { count: result.mistakes })}</p>
        </div>
      )}
      {result?.replay && <p className="muted small center">{t('screen.lessonComplete.replay')}</p>}
      {result && (result.goalJustMet || result.unitDone || result.unlocked || result.levelBadge) && (
        <ul className="card progress-news" role="status">
          {result.goalJustMet && <li>🎯 {t('screen.lessonComplete.goalMet')}</li>}
          {result.unitDone && <li>✓ {t('screen.lessonComplete.unitDone', { name: t(findUnit(result.unitDone)?.titleKey ?? '') })}</li>}
          {result.unlocked && <li>🔓 {t('screen.lessonComplete.unlocked', { name: t(findUnit(result.unlocked)?.titleKey ?? '') })}</li>}
          {result.levelBadge && <li>★ {t('screen.lessonComplete.levelBadge', { n: result.levelBadge })}</li>}
        </ul>
      )}
      {result && (
        <div className="intro-say">
          <Sheru pose={result.perfect || result.unitDone ? 'cheer' : 'happy'} size={64} />
          <div className="bubble">
            {result.unitDone && i18n.exists(`recap.${result.unitDone}`)
              ? <><p>{t('recap.lead')}</p><p>{t(`recap.${result.unitDone}`)}</p></>
              : <p>{t(result.perfect ? 'complete.sheru.perfect' : 'complete.sheru.mistakes')}</p>}
          </div>
        </div>
      )}
      {result?.newStamps && result.newStamps.length > 0 && (
        <div className="card stack center new-stamps" role="status">
          <p className="eyebrow">{t('stamp.new')}</p>
          <div className="new-stamp-row">
            {result.newStamps.map((id, i) => (
              <div key={id} className="new-stamp" style={{ ['--n' as string]: i }}>
                <StampArt id={id} earned size={88} thump />
                <strong className="small">{t(`stamp.${id}.name`)}</strong>
              </div>
            ))}
          </div>
          <Link className="btn secondary compact" to="/me">{t('stamp.view')}</Link>
        </div>
      )}
      <div className="lesson-foot">
        {next && (
          <Link className="btn" to={`/lesson/${next}`}>
            {t('screen.lessonComplete.next')}
          </Link>
        )}
        <Link className={`btn${next ? ' secondary' : ''}`} to="/learn">
          {t('screen.lessonComplete.backToPath')}
        </Link>
      </div>
    </section>
  );
}
