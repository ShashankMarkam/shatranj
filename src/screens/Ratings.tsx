import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { TopBack } from '../ui/TopBack';
import { Segmented } from '../ui/Segmented';
import { LineChart } from '../ui/LineChart';
import { useSeries, type RatingMode } from '../rating/history';

const MODES: RatingMode[] = ['puzzle', 'bots', 'bullet', 'blitz', 'rapid', 'classical', 'daily'];

/** Your rating over time, one graph per mode. Puzzles and bots come from this device; online modes are logged as you finish rated games. */
export default function Ratings() {
  const { t } = useTranslation();
  const [mode, setMode] = useState<RatingMode>('puzzle');
  const series = useSeries(mode);
  const pts = series ?? [];
  const now = pts.at(-1)?.rating;
  const peak = pts.length ? Math.max(...pts.map((p) => p.rating)) : undefined;
  const change = pts.length > 1 ? pts[pts.length - 1].rating - pts[0].rating : 0;
  return (
    <section className="stack">
      <TopBack to="/me" title={t('ratings.title')} preview={false} />
      <div className="seg-scroll">
        <Segmented<RatingMode> label={t('ratings.mode')} value={mode} onChange={setMode}
          options={MODES.map((m) => ({ value: m, label: t(`ratings.m.${m}`) }))} />
      </div>
      {series && pts.length === 0 ? (
        <div className="card stack center"><p>{t(`ratings.empty.${mode}`)}</p></div>
      ) : (
        <div className="card stack">
          <div className="tiles three">
            <div className="tile"><b>{now ?? '-'}</b><span className="eyebrow">{t('ratings.now')}</span></div>
            <div className="tile"><b>{peak ?? '-'}</b><span className="eyebrow">{t('ratings.peak')}</span></div>
            <div className="tile"><b>{change > 0 ? `+${change}` : change}</b><span className="eyebrow">{t('ratings.change')}</span></div>
          </div>
          <LineChart points={pts} label={t('ratings.chart', { mode: t(`ratings.m.${mode}`) })} />
          {pts.length < 2 && <p className="muted small">{t('ratings.more')}</p>}
          <p className="muted small">{t(mode === 'bots' ? 'ratings.noteBots' : mode === 'puzzle' ? 'ratings.notePuzzle' : 'ratings.noteOnline')}</p>
        </div>
      )}
    </section>
  );
}
