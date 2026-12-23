import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { TopBack } from '../ui/TopBack';
import { Icon } from '../app/Icon';
import { Sheru } from '../ui/Sheru';
import { ALL_UNITS } from '../content/levels';
import { IMBALANCES, STUDY_DAYS } from '../content/guides';

/** Every idea we teach, A to Z, each opening its first lesson. */
export function ConceptIndex() {
  const { t, i18n } = useTranslation();
  const units = ALL_UNITS.filter((u) => u.level <= 3 && u.lessonIds.length > 0)
    .map((u) => ({ u, title: t(u.titleKey) }))
    .sort((a, b) => a.title.localeCompare(b.title, i18n.language));
  return (
    <div className="stack doc">
      <TopBack to="/learn" title={t('concepts.title')} />
      <div className="panel p2">
        {units.map(({ u, title }) => (
          <Link key={u.id} className="panel-row" to={`/lesson/${u.lessonIds[0]}`}>
            <span className="grow"><strong>{title}</strong><span className="muted small block">{t(`recap.${u.id}`)}</span></span>
            <span className="go" aria-hidden="true">›</span>
          </Link>
        ))}
      </div>
    </div>
  );
}

/** A simple week to follow. */
export function StudyPlan() {
  const { t } = useTranslation();
  const total = STUDY_DAYS.reduce((n, d) => n + d.minutes, 0);
  return (
    <div className="stack doc">
      <TopBack to="/me/plan" title={t('plan.days')} />
      <p className="muted">{t('plan.intro', { total })}</p>
      <div className="panel p2">
        {STUDY_DAYS.map((d) => (
          <Link key={d.day} className="panel-row" to={d.to}>
            <Icon name={d.icon} size={36} />
            <span className="grow"><strong>{t(`plan.day.${d.day}`)}: {t(`plan.${d.day}.t`)}</strong><span className="muted small block">{t(`plan.${d.day}.s`)}</span></span>
            <span className="muted small">{t('plan.min', { n: d.minutes })}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}

/** The nine things to name in any position, before choosing a move. */
export function Imbalances() {
  const { t } = useTranslation();
  return (
    <div className="stack doc">
      <TopBack to="/learn" title={t('imb.title')} />
      <div className="intro-say">
        <Sheru pose="thoughtful" size={72} />
        <div className="bubble"><p>{t('imb.intro')}</p></div>
      </div>
      <div className="grid-wide">
        {IMBALANCES.map((k, i) => (
          <section key={k} className="card imb">
            <span className="plan-no now" aria-hidden="true">{i + 1}</span>
            <h2>{t(`imb.${k}.name`)}</h2>
            <p>{t(`imb.${k}.text`)}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
