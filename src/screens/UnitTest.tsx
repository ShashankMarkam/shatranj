import { Link, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { TopBack } from '../ui/TopBack';
import { Icon } from '../app/Icon';
import { ALL_UNITS } from '../content/levels';

/** Unit test intro. The test itself arrives in Phase 4. */
export default function UnitTest() {
  const { t } = useTranslation();
  const { unitId } = useParams();
  const unit = ALL_UNITS.find((u) => u.id === unitId);
  return (
    <div className="stack">
      <TopBack to="/learn" title={t('utest.title')} />
      <div className="card center stack">
        <Icon name="kalash" size={64} />
        <h2>{unit ? t(unit.titleKey) : ''}</h2>
        <p className="muted">{t('utest.rules', { total: 10, pass: 8 })}</p>
      </div>
      <button type="button" className="btn" disabled>{t('utest.start')}</button>
      <Link className="btn secondary" to="/learn">{t('common.back')}</Link>
    </div>
  );
}
