import { useId } from 'react';
import { SCENES } from './scenes';

const W = 100;
const H = 120;
const HOLES: [number, number][] = [];
for (let x = 5; x < W; x += 10) HOLES.push([x, 0], [x, H]);
for (let y = 5; y < H; y += 10) HOLES.push([0, y], [W, y]);

/** The stamp itself: perforated paper, the scene in a frame, then a strip with the app's name and the value. */
export default function StampPicture({ id }: { id: string }) {
  const s = SCENES[id];
  const uid = useId();
  if (!s) return null;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" aria-hidden="true" focusable="false">
      <defs>
        <mask id={`m${uid}`}>
          <rect width={W} height={H} fill="#fff" />
          {HOLES.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="3.2" fill="#000" />)}
        </mask>
        <clipPath id={`c${uid}`}><rect x="10" y="10" width="80" height="82" /></clipPath>
      </defs>
      <g mask={`url(#m${uid})`}>
        <rect width={W} height={H} fill="#FFFDF7" />
        <rect x="10" y="92" width="80" height="18" fill={s.band} />
      </g>
      <g clipPath={`url(#c${uid})`}>{s.art}</g>
      <path d="M10 10 H90 V110 H10 Z M10 92 H90" fill="none" stroke="#23242C" strokeWidth="1.8" />
      <text x="14" y="105" fontSize="10.5" fontWeight="700" fill="#FFFDF7" stroke="#23242C" strokeWidth="2.4" paintOrder="stroke" strokeLinejoin="round">शतरंज</text>
      <text x="86" y="105.5" textAnchor="end" fontSize="12" fontWeight="800" fill="#FFFDF7" stroke="#23242C" strokeWidth="2.4" paintOrder="stroke" strokeLinejoin="round">{s.value}</text>
    </svg>
  );
}
