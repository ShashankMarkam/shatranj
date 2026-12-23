import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { TopBack } from '../ui/TopBack';
import { Icon, type IconName } from '../app/Icon';
import { Ico } from '../ui/Ico';

const STORIES: IconName[][] = [['pawn', 'ghoda', 'bishop', 'rook'], ['kitaab', 'crown'], ['crown', 'talwar'], ['stamp', 'surya']];

/** Short true stories about where chess came from. */
export default function Heritage() {
  const { t } = useTranslation();
  const [i, setI] = useState(0);
  return (
    <section className="pg">
      <TopBack to="/learn" title={t('hr.title')} />
      <p className="eyebrow">{t('hr.n', { n: i + 1, total: STORIES.length })}</p>
      <h2 className="display" style={{ fontSize: 26 }}>{t(`hr.${i + 1}.t`)}</h2>
      <div style={{ display: 'flex', justifyContent: 'center', gap: 16, background: 'var(--mist)', borderRadius: 'var(--r)', padding: 24 }}>{STORIES[i].map((n) => <Icon key={n} name={n} size={52} />)}</div>
      <p>{t(`hr.${i + 1}.p`)}</p>
      <div className="pg-foot"><button type="button" className="btn secondary btn-ico" onClick={() => setI((i + 1) % STORIES.length)}><Ico name="next" /><span>{t('hr.next')}</span></button></div>
    </section>
  );
}
