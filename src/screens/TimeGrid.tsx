import { useTranslation } from 'react-i18next';
import { Segmented } from '../ui/Segmented';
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

export function RatedChoice({ rated, onChange }: { rated: boolean; onChange: (r: boolean) => void }) {
  const { t } = useTranslation();
  return (
    <div className="field">
      <span className="field-label">{t('live.kind')}</span>
      <Segmented<'casual' | 'rated'> label={t('live.kind')} value={rated ? 'rated' : 'casual'} onChange={(v) => onChange(v === 'rated')} options={[{ value: 'casual', label: t('live.casual') }, { value: 'rated', label: t('live.rated') }]} />
      <p className="muted small">{t(rated ? 'live.ratedNote' : 'live.friendly')}</p>
    </div>
  );
}
