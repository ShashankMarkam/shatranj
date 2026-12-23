import type { Point } from '../rating/history';

/** A plain line chart in the app's colours. Shows at most the last `max` points. */
export function LineChart({ points, label, max = 60 }: { points: Point[]; label: string; max?: number }) {
  const pts = points.slice(-max);
  if (pts.length < 2) return null;
  const W = 320, H = 140, PAD = 8;
  const lo = Math.min(...pts.map((p) => p.rating));
  const hi = Math.max(...pts.map((p) => p.rating));
  const span = Math.max(hi - lo, 40);
  const x = (i: number) => PAD + (i * (W - 2 * PAD)) / (pts.length - 1);
  const y = (r: number) => H - PAD - ((r - lo) / span) * (H - 2 * PAD);
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.rating).toFixed(1)}`).join(' ');
  const last = pts[pts.length - 1];
  return (
    <svg className="line-chart" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={label}>
      <path d={`${line} L${x(pts.length - 1)} ${H - PAD} L${x(0)} ${H - PAD} Z`} className="line-area" />
      <path d={line} className="line-stroke" />
      <path d={`M${x(pts.length - 1)} ${y(last.rating)}h0`} className="line-dot" />
    </svg>
  );
}
