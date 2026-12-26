import { Link, Navigate, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { TopBack } from '../ui/TopBack';
import { Ico } from '../ui/Ico';
import { Bubble } from '../ui/Stage';
import { THEME_LESSONS } from '../content/themeLessons';

/** "Lesson 0" of a puzzle theme: what it is, the kinds you will meet, how to spot it, then the puzzles. */
export default function ThemeLesson() {
  const { theme = '' } = useParams();
  const { t } = useTranslation();
  const kinds = THEME_LESSONS[theme];
  if (!kinds) return <Navigate to={`/train/${theme}`} replace />;
  return (
    <div className="pg theme-lesson">
      <TopBack to={`/train/${theme}`} title={t(`ptheme.${theme}`)} />
      <Bubble>{t(`tl.${theme}.what`)}</Bubble>
      <ol className="kinds" aria-label={t('tl.types')}>
        {Array.from({ length: kinds }, (_, i) => (
          <li key={i} className="card"><strong>{t(`tl.${theme}.t${i + 1}.name`)}</strong><span>{t(`tl.${theme}.t${i + 1}.text`)}</span></li>
        ))}
      </ol>
      <p className="hint"><span className="hint-tag">{t('tl.spot')}</span>{t(`tl.${theme}.spot`)}</p>
      <div className="pg-foot"><Link className="btn btn-ico" to={`/train/${theme}`}><Ico name="play" /><span>{t('tl.go')}</span></Link></div>
    </div>
  );
}
