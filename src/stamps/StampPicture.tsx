import { SCENES, star, type Plate } from './scenes';

const W = 100;
const H = 124;
/** For each colourway: the paper tint behind, the seal, its lettering and its swirls. */
const COLOURS: Record<Plate, [field: string, seal: string, text: string, swirl: string]> = {
  blue: ['#FFD9A8', '#3E6FB5', '#FFFFFF', '#7EA6E0'], orange: ['#CFE0FA', '#F2A93B', '#23294A', '#FFD083'], green: ['#FBE3C4', '#2F8055', '#FFF3DA', '#63B488'], red: ['#FCE1B6', '#E0603A', '#FFF3DA', '#F69468'],
  violet: ['#D3F0E4', '#7C4FA6', '#FFF0FA', '#B187D6'], night: ['#FAD3DD', '#232C57', '#7FE6C4', '#5568C4'], teal: ['#FBD9D0', '#17807A', '#FFE3D3', '#4DB6AB'],
};
/** The edge of the paper, bitten by round perforations. */
const EDGE = (() => {
  const r = 2.5;
  const run = (n: number, dx: number, dy: number, len: number) => { const gap = (len - n * 2 * r) / (n + 1); return Array.from({ length: n }, () => `l${dx * gap} ${dy * gap}a${r} ${r} 0 0 0 ${dx * 2 * r} ${dy * 2 * r}`).join('') + `l${dx * gap} ${dy * gap}`; };
  return `M0 0${run(12, 1, 0, W)}${run(15, 0, 1, H)}${run(12, -1, 0, W)}${run(15, 0, -1, H)}Z`;
})();
/** The seal's scalloped rim: 20 round bumps. */
const SEAL = (() => {
  const at = (i: number) => { const a = (i / 20) * Math.PI * 2; return `${(50 + 39.5 * Math.cos(a)).toFixed(2)} ${(62 + 39.5 * Math.sin(a)).toFixed(2)}`; };
  return `M${at(0)}${Array.from({ length: 20 }, (_, i) => `A6.6 6.6 0 0 1 ${at(i + 1)}`).join('')}Z`;
})();
/** Loose pen swirls round the object, the same four turned about. */
const SWIRLS = ['M28 52q4 -7 9 -4q4 3 0 6', 'M26 66q6 -3 7 2t-4 6', 'M31 79q5 -5 9 -1q2 4 -2 5', 'M41 39q4 4 8 0t8 0'];

/** The stamp: perforated paper, a flat colour, and a round seal with the value written round it. */
export default function StampPicture({ id }: { id: string }) {
  const s = SCENES[id];
  if (!s) return null;
  const [field, seal, text, swirl] = COLOURS[s.plate];
  const tilt = ((id.length * 7) % 13) - 6; // no two neighbours stand quite alike
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" aria-hidden="true" focusable="false">
      <path d={EDGE} fill="#FFFDF6" /><path d={EDGE} fill="none" stroke="#C9C2AE" strokeWidth=".5" />
      <rect x="6" y="6" width="88" height="112" rx="3" fill={field} />
      {[[17, 17, 5, seal], [82, 13, 3.2, '#FFFDF6'], [86, 110, 5, seal], [15, 108, 3, '#FFFDF6'], [68, 111, 2.2, seal]].map(([x, y, r, c]) => <path key={`${x}${y}`} d={star(x as number, y as number, r as number, 4, 0.32)} fill={c as string} />)}
      <path d={SEAL} fill={seal} />
      <g fill="none" stroke={swirl} strokeWidth="1.8" strokeLinecap="round">{SWIRLS.map((d) => <g key={d}><path d={d} /><path d={d} transform="matrix(-1 0 0 1 100 0)" /></g>)}</g>
      <path id="stamp-top" d="M20.5 62A29.5 29.5 0 0 1 79.5 62" fill="none" />
      <path id="stamp-low" d="M15.5 62A34.5 34.5 0 0 0 84.5 62" fill="none" />
      <g fill={text} fontWeight="800" textAnchor="middle" style={{ textTransform: 'uppercase' }}>
        <text fontSize={s.value.length > 9 ? 9 : 11} letterSpacing=".8"><textPath href="#stamp-top" startOffset="50%">{s.value}</textPath></text>
        <text fontSize="8.5" letterSpacing="1.8"><textPath href="#stamp-low" startOffset="50%">SHATRANJ</textPath></text>
      </g>
      <g transform={`translate(50 63) rotate(${tilt})`}>{s.art}</g>
    </svg>
  );
}
