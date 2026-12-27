import { useState, type ReactNode } from 'react';
import { nice, ticks } from './data';

/** Pill columns with diagonal shading. The tallest is filled and named; pointing at another names that one instead. */
export function Columns({ items, label, empty, every = 1 }: { items: { key: string; label: string; title: string; n: number }[]; label: string; empty: string; /** name every nth column under the axis */ every?: number }) {
  const [at, setAt] = useState<number | null>(null);
  const max = Math.max(...items.map((x) => x.n), 0);
  const marks = ticks(max);
  const top = marks[marks.length - 1];
  const peak = max ? items.findIndex((x) => x.n === max) : -1;
  const on = at ?? peak;
  return (
    <div className={`dash-cols${items[0].label.length > 3 ? ' dates' : ''}`} role="group" aria-label={label} onPointerLeave={() => setAt(null)}>
      <div className="dash-grid" aria-hidden="true">{[...marks].reverse().map((m) => <span key={m}><i>{nice(m)}</i></span>)}</div>
      <div className="dash-bars">
        {items.map((x, i) => (
          <button key={x.key} type="button" className={`dash-col${i === on ? ' on' : ''}`} aria-label={`${x.title}: ${x.n}`} onPointerEnter={() => setAt(i)} onFocus={() => setAt(i)} onBlur={() => setAt(null)}>
            <span className="dash-slot">
              {x.n > 0 && <span className="dash-bar" style={{ height: `${(100 * x.n) / top}%` }} />}
              {i === on && <span className={`dash-tip${i < items.length / 3 ? ' start' : i >= (2 * items.length) / 3 ? ' end' : ''}`} style={{ bottom: `calc(${(100 * x.n) / top}% + 8px)` }}><b>{nice(x.n)}</b>{at !== null && ` ${x.title}`}</span>}
            </span>
            <small aria-hidden="true">{i % every === 0 ? x.label : ' '}</small>
          </button>
        ))}
      </div>
      {!max && <p className="dash-none">{empty}</p>}
    </div>
  );
}

/** One line over time with a soft fill. Pointing at it, or the arrow keys, read out one day. */
export function Area({ points, label }: { points: { title: string; n: number }[]; label: string }) {
  const [at, setAt] = useState<number | null>(null);
  const top = ticks(Math.max(...points.map((p) => p.n), 0)).at(-1)!;
  const x = (i: number) => (points.length < 2 ? 50 : (100 * i) / (points.length - 1));
  const y = (n: number) => 100 - (92 * n) / top;
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(2)} ${y(p.n).toFixed(2)}`).join('');
  const p = at === null ? null : points[at];
  return (
    <div
      className="dash-area" role="slider" tabIndex={0} aria-label={label} aria-valuemin={0} aria-valuemax={points.length - 1} aria-valuenow={at ?? points.length - 1}
      aria-valuetext={`${points[at ?? points.length - 1].title}: ${points[at ?? points.length - 1].n}`}
      onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setAt(Math.min(points.length - 1, Math.max(0, Math.round(((e.clientX - r.left) / r.width) * (points.length - 1))))); }}
      onPointerLeave={() => setAt(null)} onBlur={() => setAt(null)}
      onKeyDown={(e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); setAt(Math.min(points.length - 1, Math.max(0, (at ?? points.length - 1) + d))); } }}
    >
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {[8, 38.6, 69.3, 100].map((v) => <line key={v} x1="0" x2="100" y1={v} y2={v} className="dash-rule" />)}
        <path d={`${line}L100 100L0 100Z`} className="dash-fill" /><path d={line} className="dash-line" />
      </svg>
      <small className="dash-top-mark" aria-hidden="true">{nice(top)}</small>
      {p && at !== null && (
        <>
          <span className="dash-cross" style={{ left: `${x(at)}%` }} /><span className="dash-dot" style={{ left: `${x(at)}%`, top: `${y(p.n)}%` }} />
          <span className={`dash-tip${x(at) < 34 ? ' start' : x(at) > 66 ? ' end' : ''}`} style={{ left: `${x(at)}%`, top: 0 }}><b>{p.n}</b> {p.title}</span>
        </>
      )}
    </div>
  );
}

/** Names with a bar each, longest first. */
export function Rows({ items, empty, of }: { /** what a full bar means; the largest value when left out */ of?: number; items: { key: string; label: ReactNode; n: number; value?: string; note?: string }[]; empty: string }) {
  const max = Math.max(...items.map((x) => x.n), 0);
  if (!items.length || (!max && !of)) return <p className="dash-none flat">{empty}</p>;
  return (
    <ul className="dash-rows">
      {items.map((x) => <li key={x.key} title={x.note}><span>{x.label}</span><b>{x.value ?? nice(x.n)}</b><i aria-hidden="true"><i style={{ width: `${(100 * x.n) / (of ?? max)}%` }} /></i></li>)}
    </ul>
  );
}
