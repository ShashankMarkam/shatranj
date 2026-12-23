import { useTranslation } from 'react-i18next';
import type { Tally } from '../games/stats';
import type { Outcome } from '../games/store';

const KINDS = ['won', 'drew', 'lost'] as const;

/** Won, drawn and lost as one bar. `counts` writes the numbers under it. */
export function ResultBar({ tally, counts }: { tally: Tally; counts?: boolean }) {
  const { t } = useTranslation();
  return (
    <div className="res">
      <div className="res-bar" role="img" aria-label={t('insights.record', { won: tally.won, drew: tally.drew, lost: tally.lost })}>
        {KINDS.map((k) => tally[k] > 0 && <i key={k} className={k} style={{ flexGrow: tally[k] }} />)}
      </div>
      {counts && <div className="row-between small" aria-hidden="true">{KINDS.map((k) => <span key={k} className={k}><b className="num">{tally[k]}</b> {t(`hist.${k}`)}</span>)}</div>}
    </div>
  );
}

/** The last results in a row of dots, newest on the right. */
export function Form({ form }: { form: Outcome[] }) {
  const { t } = useTranslation();
  return <span className="form" role="img" aria-label={form.map((o) => t(`hist.r.${o}`)).join(', ')}>{form.map((o, i) => <i key={i} className={o} />)}</span>;
}
