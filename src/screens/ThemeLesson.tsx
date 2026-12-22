import { Link, Navigate, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { TopBack } from '../ui/TopBack';
import { Ico } from '../ui/Ico';
import { Icon } from '../app/Icon';
import { THEME_ICON } from '../puzzles/themes';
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
      <div className="cat-banner" style={{ ['--wash' as string]: '#C7D8EC' }}>
        <Icon name={THEME_ICON[theme] ?? 'board'} size={56} />
        <div>
          <p className="eyebrow">{t('tl.eyebrow')}</p>
          <h1 className="display">{t(`ptheme.${theme}`)}</h1>
        </div>
      </div>
      <section className="card stack" aria-labelledby="tl-what">
        <h2 id="tl-what">{t('tl.what')}</h2>
        <p>{t(`tl.${theme}.what`)}</p>
      </section>
      <section className="stack" aria-labelledby="tl-types">
        <h2 id="tl-types">{t('tl.types')}</h2>
        <ol className="kinds">
          {Array.from({ length: kinds }, (_, i) => (
            <li key={i} className="card">
              <span className="plan-no">{i + 1}</span>
              <span className="grow"><strong>{t(`tl.${theme}.t${i + 1}.name`)}</strong><span className="block">{t(`tl.${theme}.t${i + 1}.text`)}</span></span>
            </li>
          ))}
        </ol>
      </section>
      <section className="card stack spot" aria-labelledby="tl-spot">
        <h2 id="tl-spot">{t('tl.spot')}</h2>
        <p>{t(`tl.${theme}.spot`)}</p>
      </section>
      <div className="pg-foot"><Link className="btn btn-ico" to={`/train/${theme}`}><Ico name="play" /><span>{t('tl.go')}</span></Link></div>
    </div>
  );
}
