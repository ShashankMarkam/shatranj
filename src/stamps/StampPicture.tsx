import { INK, SCENES, type Plate } from './scenes';

const W = 100;
const H = 124;
/** Light and dark of each printing plate. */
const PLATES: Record<Plate, [string, string, string]> = {
  blue: ['#BCD5F5', '#4A7CC4', '#1F3F7C'], orange: ['#FFE0A6', '#EE9A35', '#A34D12'], green: ['#C6E8CB', '#4FA06C', '#1D5B3C'], red: ['#F9CDC2', '#D3604F', '#7E2130'],
  violet: ['#DDD2F6', '#8468C4', '#43307D'], night: ['#5E77B4', '#2B3B70', '#121A38'], teal: ['#BFE8E6', '#3F9BA4', '#155863'],
};
const METALS: Record<string, string[]> = {
  gold: ['#FFF3B8', '#F6C445', '#B9781B'], gold2: ['#FFE48A', '#DE9E2C', '#8F5614'], silver: ['#FFFFFF', '#C6D0DF', '#77859E'], silver2: ['#EEF2F8', '#A9B6CA', '#64728B'], paper: ['#FFFFFF', '#F7EFDC', '#D8C7A0'], onyx: ['#7A86A8', '#343D5C', '#141A30'],
  ruby: ['#FF9A8C', '#D23B3F', '#7C1428'], emerald: ['#A6E6B4', '#3D9E62', '#145238'], sapphire: ['#A9CCFF', '#3D73C8', '#173670'], ice: ['#FFFFFF', '#A9DDF5', '#3F8FBE'], stone: ['#F0EBDD', '#BDB6A6', '#7D776A'], wood: ['#D79A5C', '#96592C', '#4E2A13'], fire: ['#FFD45E', '#F2762A', '#B8231F'],
};
/** The edge of the paper, bitten by round perforations. */
const EDGE = (() => {
  const r = 2.5;
  const run = (n: number, dx: number, dy: number, len: number) => { const gap = (len - n * 2 * r) / (n + 1); return Array.from({ length: n }, () => `l${dx * gap} ${dy * gap}a${r} ${r} 0 0 0 ${dx * 2 * r} ${dy * 2 * r}`).join('') + `l${dx * gap} ${dy * gap}`; };
  return `M0 0${run(12, 1, 0, W)}${run(15, 0, 1, H)}${run(12, -1, 0, W)}${run(15, 0, -1, H)}Z`;
})();
/** A banknote rosette: one line looping round a circle. */
const rosette = (cx: number, cy: number, r: number, a: number, n: number, turn = 0) => {
  const N = 220;
  let d = '';
  for (let i = 0; i <= N; i++) { const t = (i / N) * Math.PI * 2; const q = r + a * Math.sin(n * t + turn); d += `${i ? 'L' : 'M'}${(cx + q * Math.cos(t)).toFixed(1)} ${(cy + q * Math.sin(t)).toFixed(1)}`; }
  return `${d}Z`;
};
const GUILLOCHE = [0, 1.05, 2.1, 3.15, 4.2, 5.25].map((k) => rosette(50, 54, 35, 9, 12, k)).join('') + [0, 1.57, 3.14, 4.71].map((k) => rosette(50, 54, 20, 7, 9, k)).join('');
const WAVES = Array.from({ length: 24 }, (_, i) => { const y = 12 + i * 4; return `M6 ${y}q5.500 -3 11 0t11 0t11 0t11 0t11 0t11 0t11 0t11 0`; }).join('');

/** The stamp: perforated paper, an engraved plate with its own rosettes and frame, the picture, and a ribbon with the value. */
export default function StampPicture({ id }: { id: string }) {
  const s = SCENES[id];
  if (!s) return null;
  const [hi, mid, lo] = PLATES[s.plate];
  const wide = Math.min(76, 22 + s.value.length * 5.4);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" aria-hidden="true" focusable="false">
      <defs>
        {Object.entries(METALS).map(([k, c]) => <linearGradient key={k} id={`g-${k}`} x1="0.15" y1="0" x2="0.75" y2="1">{c.map((x, i) => <stop key={i} offset={[0, 0.5, 1][i]} stopColor={x} />)}</linearGradient>)}
        <radialGradient id={`pl-${s.plate}`} cx="50%" cy="42%" r="72%"><stop offset="0" stopColor={hi} /><stop offset=".55" stopColor={mid} /><stop offset="1" stopColor={lo} /></radialGradient>
        <pattern id="hatch" width="1.500" height="1.500" patternUnits="userSpaceOnUse" patternTransform="rotate(40)"><path d="M0 0V1.500" stroke={INK} strokeWidth=".6" /></pattern>
        <clipPath id="plate"><rect x="6" y="6" width="88" height="112" rx="2" /></clipPath>
        <clipPath id="gate"><path d="M32 90V52A18 18 0 0 1 68 52V90Z" /></clipPath>
      </defs>
      <path d={EDGE} fill="#FFFDF6" /><path d={EDGE} fill="none" stroke="#C9C2AE" strokeWidth=".5" />
      <g clipPath="url(#plate)">
        <rect x="6" y="6" width="88" height="112" fill={`url(#pl-${s.plate})`} />
        <path d={WAVES} fill="none" stroke="#fff" strokeWidth=".35" opacity=".28" />
        <path d={GUILLOCHE} fill="none" stroke="#fff" strokeWidth=".32" opacity=".55" />
        {s.art}
      </g>
      <rect x="6" y="6" width="88" height="112" rx="2" fill="none" stroke={lo} strokeWidth="1.600" />
      <rect x="8.200" y="8.200" width="83.600" height="107.600" rx="1" fill="none" stroke="#FFF3C9" strokeWidth=".7" />
      {[[6, 6, 0], [94, 6, 90], [94, 118, 180], [6, 118, 270]].map(([x, y, r]) => <g key={r} transform={`translate(${x} ${y}) rotate(${r})`}><path d="M0 0H15Q15 5 10 6Q12 11 6 10Q5 15 0 15Z" fill={lo} /><path d="M2 2H10Q9 4 6.500 4.300Q7 7 4.300 6.500Q4 9 2 10Z" fill="url(#g-gold)" /></g>)}
      <path d={`M30 6H70L66.500 14.500H33.500Z`} fill={lo} /><text x="50" y="12.600" textAnchor="middle" fontSize="5.200" fontWeight="800" letterSpacing=".9" fill="#FFF3C9">SHATRANJ</text>
      <path d={`M${50 - wide / 2} 98h-7l3.500 6l-3.500 6h7ZM${50 + wide / 2} 98h7l-3.500 6l3.500 6h-7Z`} fill="url(#g-gold2)" stroke={INK} strokeWidth=".8" strokeLinejoin="round" />
      <rect x={50 - wide / 2} y="96" width={wide} height="14" rx="1.500" fill="url(#g-gold)" stroke={INK} strokeWidth="1" />
      <text x="50" y="106.300" textAnchor="middle" fontSize={s.value.length > 9 ? 7.6 : 9} fontWeight="800" fill={INK}>{s.value}</text>
    </svg>
  );
}
