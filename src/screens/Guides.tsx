import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { TopBack } from '../ui/TopBack';
import { Parts } from '../ui/Parts';
import { SheruSays } from '../ui/bits';
import { ALL_UNITS } from '../content/levels';
import { IMBALANCES } from '../content/guides';

const TABS = 4;
const key = (title: string) => title.replace(/^The /, '').toUpperCase(); // "The bishop" is under B

/** Every idea we teach, A to Z, each opening its first lesson. A phone shows a quarter of the alphabet at a time. */
export function ConceptIndex() {
  const { t, i18n } = useTranslation();
  const units = ALL_UNITS.filter((u) => u.lessonIds.length > 0)
    .map((u) => ({ u, title: t(u.titleKey) }))
    .sort((a, b) => key(a.title).localeCompare(key(b.title), i18n.language));
  const size = Math.ceil(units.length / TABS);
  const parts = Array.from({ length: TABS }, (_, i) => units.slice(i * size, (i + 1) * size)).map((some, i) => ({
    id: String(i), tab: [...new Set([some[0], some.at(-1)!].map((x) => key(x.title)[0]))].join('–'),
    body: some.map(({ u, title }) => <Link key={u.id} className="big-row" to={`/lesson/${u.lessonIds[0]}`} title={t(`recap.${u.id}`)}>{title}</Link>),
  }));
  return (
    <div className="stack">
      <TopBack to="/learn" title={t('concepts.title')} />
      <Parts className="flow concepts" label={t('concepts.title')} parts={parts} />
    </div>
  );
}

/** The nine things to name in any position, before choosing a move. */
export function Imbalances() {
  const { t } = useTranslation();
  const [at, setAt] = useState<string | null>(null); // a phone shows the names, and Sheru explains the one you tap
  return (
    <div className="stack doc">
      <TopBack to="/learn" title={t('imb.title')} />
      <SheruSays live><p>{at ? <><strong>{t(`imb.${at}.name`)}.</strong> {t(`imb.${at}.text`)}</> : t('imb.intro')}</p></SheruSays>
      <div className="imb-tiles phone-only">
        {IMBALANCES.map((k, i) => (
          <button key={k} type="button" aria-pressed={k === at} onClick={() => setAt(k === at ? null : k)}><span className="plan-no now" aria-hidden="true">{i + 1}</span><strong>{t(`imb.${k}.name`)}</strong></button>
        ))}
      </div>
      <div className="grid-wide wide-only">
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
