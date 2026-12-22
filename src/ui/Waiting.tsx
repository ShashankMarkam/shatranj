import { useTranslation } from 'react-i18next';

/** Grey rows the size of the list that is on its way, so nothing jumps when it arrives. */
export function Waiting({ rows = 3 }: { rows?: number }) {
  const { t } = useTranslation();
  return (
    <div className="panel waiting" role="status">
      <span className="sr-only">{t('lb.loading')}</span>
      {Array.from({ length: rows }, (_, i) => <div key={i} className="panel-row" aria-hidden="true"><i /><span><b /><b /></span></div>)}
    </div>
  );
}
