import { useTranslation } from 'react-i18next';

/** How the games ended: White's wins, draws and Black's wins as one bar. */
export function SplitBar({ parts }: { parts: readonly [number, number, number] }) {
  const { t } = useTranslation();
  const all = parts[0] + parts[1] + parts[2] || 1;
  const w = Math.round((parts[0] / all) * 100), b = Math.round((parts[2] / all) * 100), d = 100 - w - b;
  const label = t('lib.split', { w, d, b });
  return (
    <span className="ms-bar" role="img" aria-label={label} title={label}>
      {([['', w], ['d', d], ['b', b]] as const).map(([side, p]) => <i key={side} className={side} style={{ width: `${p}%` }}>{p > 14 && `${p}%`}</i>)}
    </span>
  );
}
