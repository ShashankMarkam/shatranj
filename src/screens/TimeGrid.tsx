import { useTranslation } from 'react-i18next';
import { isDaily, speedOf, TIME_CONTROLS } from '../live/game';

/** The clock choices shared by "Play online" and "Play a friend". */
export function TimeGrid({ value, onChange, daily = false }: { value: number; onChange: (i: number) => void; daily?: boolean }) {
  const { t } = useTranslation();
  return (
    <div className="field">
      <span className="field-label">{t('live.time')}</span>
      <div className="tc-grid">
        {TIME_CONTROLS.map((c, i) => (daily || !isDaily(c)) && (
          <button key={i} type="button" className="seg tc" aria-pressed={i === value} onClick={() => onChange(i)}>
            <strong>{isDaily(c) ? t('mygames.dayShort', { count: c.base / 86400 }) : `${c.base / 60}+${c.inc}`}</strong>
            <span className="small">{t(`live.speed.${speedOf(c)}`)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
