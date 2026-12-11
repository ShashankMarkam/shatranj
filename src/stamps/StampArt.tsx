import { Icon } from '../app/Icon';
import { findStamp, STAMP_IDS } from './catalog';

const WASH = ['#EDA9B9', '#F2B04C', '#9DB596', '#C7D8EC'];

/** Perforated postage-stamp art. Earned: coloured with its icon. Locked: faint outline. */
export function StampArt({ id, earned, size = 96, thump = false }: { id: string; earned: boolean; size?: number; thump?: boolean }) {
  const def = findStamp(id);
  const wash = WASH[Math.max(0, STAMP_IDS.indexOf(id)) % WASH.length];
  const w = 100;
  const h = 120;
  const holes: [number, number][] = [];
  for (let x = 5; x < w; x += 10) holes.push([x, 0], [x, h]);
  for (let y = 5; y < h; y += 10) holes.push([0, y], [w, y]);
  const mask = `stampmask-${id}`;
  return (
    <span className={`stamp-art${earned ? ' earned' : ' locked'}${thump ? ' thump' : ''}`} style={{ width: size, height: size * 1.2 }}>
      <svg viewBox={`0 0 ${w} ${h}`} width="100%" height="100%" aria-hidden="true" focusable="false">
        <defs>
          <mask id={mask}>
            <rect width={w} height={h} fill="#fff" />
            {holes.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="3.2" fill="#000" />)}
          </mask>
        </defs>
        <g mask={`url(#${mask})`}>
          <rect width={w} height={h} fill={earned ? 'var(--surface)' : 'var(--mist)'} />
          {earned && <rect width={w} height={h} fill={wash} fillOpacity="0.28" />}
        </g>
        <rect x="9" y="9" width={w - 18} height={h - 18} fill="none" stroke={earned ? 'var(--text)' : 'var(--border)'} strokeWidth="1.4" strokeDasharray={earned ? undefined : '3 3'} />
        {earned && <path d="M9 96h82" stroke="var(--text)" strokeWidth="1" opacity="0.5" />}
      </svg>
      <span className="stamp-icon">
        <Icon name={earned ? (def?.icon ?? 'stamp') : 'lock'} size={Math.round(size * 0.46)} width={earned ? 3 : 3.4} draw={earned && thump} />
      </span>
    </span>
  );
}
