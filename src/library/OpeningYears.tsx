import { useMemo, useState, type PointerEvent } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import type { Side } from '../openings/data';
import type { MasterGame } from './library';
import { Face, Flag } from './Person';
import { SplitBar } from './SplitBar';
import { byDecade, score, specialists, type Hit } from './search';

const pct = (n: number) => (n >= 10 || n === 0 ? Math.round(n) : Math.round(n * 10) / 10);

/** How often an opening was played in each ten years, how its games ended, and who knew it best. */
export function OpeningYears({ all, hits, side, to }: { all: MasterGame[]; hits: Hit[]; /** The side that chooses it. */ side: Side; to: (player: string) => string }) {
  const { t } = useTranslation();
  const years = useMemo(() => {
    const got = byDecade(all, hits);
    // the years without any games here stay as a gap
    return Array.from({ length: (got.at(-1)!.year - got[0].year) / 10 + 1 }, (_, i) => got[0].year + i * 10).map((year) => got.find((d) => d.year === year) ?? { year, n: 0, of: 0, pct: 0 });
  }, [all, hits]);
  const top = years.reduce((best, d, i) => (d.pct > years[best].pct ? i : best), 0);
  const [at, setAt] = useState<number | null>(null);
  const now = years[at ?? top];
  const point = (e: PointerEvent<HTMLDivElement>) => { const box = e.currentTarget.getBoundingClientRect(); setAt(Math.max(0, Math.min(years.length - 1, Math.floor(((e.clientX - box.left) / box.width) * years.length)))); };
  const count = (r: 'w' | 'd' | 'b') => hits.filter((h) => h.game.result === r).length;
  const say = (d: typeof now) => (d.of ? t('lib.years.of', { pct: pct(d.pct), year: d.year, count: d.n }) : t('lib.years.none', { year: d.year }));
  return (
    <div className="oy stack">
      <SplitBar parts={[count('w'), count('d'), count('b')]} />
      <section>
        <h2 className="coach-h">{t('lib.years.title')}</h2>
        <p className="oy-now" aria-live="polite">{say(now)}</p>
        <div className="oy-plot" role="slider" tabIndex={0} aria-label={t('lib.years.title')} aria-valuemin={years[0].year} aria-valuemax={years.at(-1)!.year} aria-valuenow={now.year} aria-valuetext={say(now)}
          onPointerMove={point} onPointerDown={point} onPointerLeave={() => setAt(null)} onBlur={() => setAt(null)}
          onKeyDown={(e) => { const d = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0; if (d) { e.preventDefault(); setAt(Math.max(0, Math.min(years.length - 1, (at ?? top) + d))); } }}>
          {years.map((d, i) => <i key={d.year} className={i === (at ?? top) ? 'on' : ''}><b style={{ height: `${d.pct ? Math.max(2, (d.pct / years[top].pct) * 100) : 0}%` }} /></i>)}
        </div>
        <div className="oy-axis num" aria-hidden="true">{years.map((d) => <span key={d.year}>{d.year % 50 === 0 ? d.year : ''}</span>)}</div>
      </section>
      <section>
        <h2 className="coach-h">{t('lib.years.who')}</h2>
        <div className="list-rows">
          {specialists(hits, side).map((p) => <Link key={p.name} to={to(p.name)}><span className="face-flag"><Face name={p.name} size={36} /><Flag name={p.name} /></span><strong className="grow">{p.name}</strong><span className="muted small num">{t('lib.games', { count: p.n, n: p.n })} · {score(p)}%</span></Link>)}
        </div>
      </section>
    </div>
  );
}
