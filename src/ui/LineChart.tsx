import { useState, type PointerEvent } from 'react';
import { useTranslation } from 'react-i18next';
import type { Point } from '../rating/history';
import { showDate } from '../progress/dates';

const W = 320, H = 140, PAD = 8;

/** A line chart in the app's colours. Plain: the last `max` points, evenly spaced. `axis`: spaced by date, with a scale, dates and a reading under the finger. */
export function LineChart({ points, label, max = 60, axis = false }: { points: Point[]; label: string; max?: number; axis?: boolean }) {
  const { i18n } = useTranslation();
  const [at, setAt] = useState<number | null>(null);
  const pts = points.slice(-max);
  if (pts.length < 2) return null;
  let lo = Math.min(...pts.map((p) => p.rating));
  let hi = Math.max(...pts.map((p) => p.rating));
  const step = [10, 20, 50, 100, 200, 500].find((s) => Math.ceil(hi / s) - Math.floor(lo / s) <= 4) ?? 1000;
  if (axis) {
    lo = Math.floor(lo / step) * step;
    hi = Math.max(Math.ceil(hi / step) * step, lo + 2 * step);
  }
  const span = axis ? hi - lo : Math.max(hi - lo, 40);
  const times = pts.map((p) => Date.parse(p.at));
  const [t0, t1] = [times[0], times[times.length - 1]];
  const x = (i: number) => PAD + (W - 2 * PAD) * (axis && t1 > t0 ? (times[i] - t0) / (t1 - t0) : i / (pts.length - 1));
  const y = (r: number) => H - PAD - ((r - lo) / span) * (H - 2 * PAD);
  const end = pts.length - 1;
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.rating).toFixed(1)}`).join(' ');
  const svg = (
    <svg className="line-chart" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={label}>
      {axis && ticks(lo, hi, step).map((r) => <path key={r} d={`M0 ${y(r)}H${W}`} className="line-grid" />)}
      <path d={`${line} L${x(end)} ${H - PAD} L${x(0)} ${H - PAD} Z`} className="line-area" />
      <path d={line} className="line-stroke" />
      {at !== null && at <= end && <path d={`M${x(at)} 0V${H}`} className="line-grid" />}
      <path d={`M${x(at ?? end)} ${y(pts[at ?? end]?.rating ?? pts[end].rating)}h0`} className="line-dot" />
    </svg>
  );
  if (!axis) return svg;
  const find = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - box.left) / box.width) * W;
    setAt(pts.reduce((best, _, i) => (Math.abs(x(i) - px) <= Math.abs(x(best) - px) ? i : best), 0));
  };
  const day = (p: Point) => showDate(p.at, i18n.language, { day: 'numeric', month: 'short', ...(t1 - t0 > 300 * 864e5 && { year: 'numeric' }) });
  const read = at !== null ? pts[at] : undefined;
  return (
    <div className="chart">
      <div className="chart-plot" tabIndex={0} role="group" aria-label={label} onPointerMove={find} onPointerDown={find} onPointerLeave={() => setAt(null)} onBlur={() => setAt(null)}
        onKeyDown={(e) => { const d = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0; if (d) { e.preventDefault(); setAt(Math.max(0, Math.min(end, (at ?? end) + d))); } }}>
        {svg}
        {read && at !== null && <output className="chart-tip" style={{ left: `clamp(48px, ${(x(at) / W) * 100}%, calc(100% - 48px))` }}><b className="num">{read.rating}</b> {day(read)}</output>}
      </div>
      <div className="chart-scale num" aria-hidden="true">{ticks(lo, hi, step).map((r) => <span key={r} style={{ top: `${(y(r) / H) * 100}%` }}>{r}</span>)}</div>
      <div className="chart-dates row-between muted tiny"><span>{day(pts[0])}</span><span>{day(pts[end])}</span></div>
    </div>
  );
}

const ticks = (lo: number, hi: number, step: number): number[] => Array.from({ length: Math.round((hi - lo) / step) + 1 }, (_, i) => lo + i * step);
