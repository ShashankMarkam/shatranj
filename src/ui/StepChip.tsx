import { useTranslation } from 'react-i18next';

/** The "Step 2 of 3" chip at the top of the first-minute screens (canvas W01 to W03). */
export function StepChip({ n, total = 3, label }: { n: number; total?: number; label?: string }) {
  const { t } = useTranslation();
  const text = label ?? t('ob.step', { n, total });
  return (
    <span className="w-step" aria-label={text}>
      {text}
      <span className="w-dots" aria-hidden="true">{Array.from({ length: total }, (_, i) => <i key={i} className={i < n ? 'on' : ''} />)}</span>
    </span>
  );
}
