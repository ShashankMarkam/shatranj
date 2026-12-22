import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Outcome } from '../games/store';

const KING = '/art/rank-king.svg';
const COLOURS = ['#F2A63B', '#3E6DB5', '#DE8AA3', '#4E9B63'];

/** Confetti pieces around a centre point. The .cf style plays them once; calm motion hides them. */
function Confetti() {
  return Array.from({ length: 22 }, (_, i) => {
    const a = (i / 22) * Math.PI * 2;
    const r = 70 + (i % 4) * 22;
    return <span key={i} className="cf" style={{ ['--dx' as string]: `${Math.round(Math.cos(a) * r)}px`, ['--dy' as string]: `${Math.round(Math.sin(a) * r)}px`, ['--rot' as string]: `${(i % 2 ? 1 : -1) * (120 + i * 14)}deg`, background: COLOURS[i % 4], animationDelay: `${0.45 + (i % 5) * 0.04}s` }} />;
  });
}

/** What happened, as a short scene: a win crowns your king, a loss tips it over, a draw brings two kings together. */
export function ResultArt({ outcome }: { outcome: Outcome }) {
  return (
    <div className={`ra ra-${outcome}`} aria-hidden="true">
      <span className="ra-disc" />
      {outcome === 'won' && <><span className="ra-rays" /><Confetti /></>}
      <img className="ra-king" src={KING} alt="" />
      {outcome === 'drew' && <img className="ra-king ra-other" src={KING} alt="" />}
      {outcome === 'won' && (
        <svg className="ra-crown" viewBox="0 0 48 30"><path d="M4 27 L2 8 L14 16 L24 2 L34 16 L46 8 L44 27 Z" fill="#F2A63B" stroke="#23242C" strokeWidth="2.5" strokeLinejoin="round" /><circle cx="24" cy="20" r="3" fill="#DE8AA3" stroke="#23242C" strokeWidth="1.8" /></svg>
      )}
    </div>
  );
}

const still = () => document.documentElement.dataset.calm === '1' || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
const MS = 900;

/** A rating that counts from the old number to the new one, with the change beside it. */
export function RatingCount({ from, to }: { from: number; to: number }) {
  const { t } = useTranslation();
  const [n, setN] = useState(() => (still() ? to : from));
  useEffect(() => {
    if (still()) return;
    let raf = 0;
    const begin = performance.now() + 250;
    const step = (now: number) => {
      const p = Math.min(1, Math.max(0, (now - begin) / MS));
      setN(Math.round(from + (to - from) * (1 - (1 - p) ** 3)));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [from, to]);
  const d = to - from;
  const dir = d > 0 ? 'up' : d < 0 ? 'down' : 'same';
  return (
    <span className={`rc rc-${dir}`}>
      <span className="sr-only">{t('rc.alt', { from, to })}</span>
      <span className="rc-n num" aria-hidden="true">{n}</span>
      <span className="rc-d num" aria-hidden="true">
        {d !== 0 && <svg width="12" height="12" viewBox="0 0 12 12"><path d={d > 0 ? 'M6 1 L11 10 H1 Z' : 'M6 11 L1 2 H11 Z'} fill="currentColor" /></svg>}
        {d > 0 ? `+${d}` : d < 0 ? `−${-d}` : '0'}
      </span>
    </span>
  );
}
