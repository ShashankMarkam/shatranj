import { useState } from 'react';
import { Link } from 'react-router';
import { Empty } from '../ui/Empty';
import { useTranslation } from 'react-i18next';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../progress/db';
import { showDate } from '../progress/dates';
import { TopBack } from '../ui/TopBack';
import { Segmented } from '../ui/Segmented';
import { LineChart } from '../ui/LineChart';
import { useSeries, type RatingMode } from '../rating/history';

const MODES: RatingMode[] = ['puzzle', 'bots', 'bullet', 'blitz', 'rapid', 'classical', 'daily'];

/** Your rating over time, one graph per mode. Puzzles and bots come from this device; online modes are logged as you finish rated games. */
export default function Ratings() {
  const { t, i18n } = useTranslation();
  const [mode, setMode] = useState<RatingMode>('puzzle');
  const series = useSeries(mode);
  const imported = useLiveQuery(() => db.rating.get('main'), []);
  const pts = series ?? [];
  const now = pts.at(-1)?.rating;
  const peak = pts.length ? Math.max(...pts.map((p) => p.rating)) : undefined;
  const change = pts.length > 1 ? pts[pts.length - 1].rating - pts[0].rating : 0;
  return (
    <section className="stack">
      <TopBack to="/me" title={t('ratings.title')} />
      <div className="seg-scroll">
        <Segmented<RatingMode> label={t('ratings.mode')} value={mode} onChange={setMode}
          options={MODES.map((m) => ({ value: m, label: t(`ratings.m.${m}`) }))} />
      </div>
      {series && pts.length === 0 ? (
        <Empty><p>{t(`ratings.empty.${mode}`)}</p></Empty>
      ) : (
        <>
          <div><span className="num rv-acc">{now ?? '…'}</span>{pts.length > 1 && <> <span className="num" style={{ color: change >= 0 ? 'var(--hl-right)' : 'var(--hl-wrong)' }}>{change >= 0 ? '+' : '−'}{Math.abs(change)}</span></>}<br /><span className="muted small">{t('ratings.peak')}: <span className="num">{peak ?? '…'}</span></span></div>
          <LineChart points={pts} label={t('ratings.chart', { mode: t(`ratings.m.${mode}`) })} />
          {pts.length > 1 && <div className="row-between muted tiny"><span>{showDate(pts[Math.max(0, pts.length - 60)].at, i18n.language)}</span><span>{showDate(pts[pts.length - 1].at, i18n.language)}</span></div>}
          {pts.length < 2 && <p className="muted small">{t('ratings.more')}</p>}
          <p className="muted small">{t(mode === 'bots' ? 'ratings.noteBots' : mode === 'puzzle' ? 'ratings.notePuzzle' : 'ratings.noteOnline')}</p>
          <Link className="small" to={imported ? `/start/import/${imported.site}` : '/start'}>{t(imported ? 'me.reimport' : 'me.findLevel')} ›</Link>
        </>
      )}
    </section>
  );
}
