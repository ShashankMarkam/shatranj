import type { ReactElement, ReactNode } from 'react';

/** Hand-drawn Indian festive scenery for the Learn path: diyas, sweets, snacks and rangoli, in the same thin-ink-and-pale-wash
 *  style as the icons. Every piece is decoration only (aria-hidden); colours come from classes so dark mode works. */
const S = { fill: 'none', stroke: 'currentColor', strokeWidth: 2.2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

function Svg({ children, label }: { children: ReactNode; label: string }) {
  return (
    <svg className={`festive-art art-${label}`} viewBox="0 0 100 100" aria-hidden="true" focusable="false" {...S}>
      {children}
    </svg>
  );
}

const Diya = () => (
  <Svg label="diya">
    <path className="w-gold" d="M50 56C36 44 44 30 50 16C56 30 64 44 50 56Z" />
    <path className="w-red" d="M50 54C44 48 47 42 50 36C53 42 56 48 50 54Z" />
    <path d="M8 60C12 84 88 84 92 60C70 66 30 66 8 60Z" className="w-clay" />
    <path d="M50 58V64" />
    <path d="M24 70q4 4 8 0M44 74q6 4 12 0M68 70q4 4 8 0" strokeWidth="1.5" />
    <path d="M30 28l-5-5M70 28l5-5M20 42l-6-2M80 42l6-2" strokeWidth="1.6" />
    <path d="M30 90H70" />
  </Svg>
);
const Ladoo = () => (
  <Svg label="ladoo">
    <ellipse className="w-white" cx="50" cy="78" rx="44" ry="12" />
    <ellipse cx="50" cy="78" rx="30" ry="6.5" strokeWidth="1.2" />
    <circle className="w-gold" cx="32" cy="64" r="14" />
    <circle className="w-gold" cx="68" cy="64" r="14" />
    <circle className="w-gold" cx="50" cy="42" r="14" />
    {[[28, 60], [36, 68], [64, 60], [72, 68], [46, 38], [54, 46], [50, 56]].map(([x, y]) => (
      <circle key={`${x}${y}`} cx={x} cy={y} r="1.6" className="w-clay" stroke="none" />
    ))}
    <path d="M44 26q6-6 12 0" strokeWidth="1.4" />
  </Svg>
);
const Jalebi = () => (
  <Svg label="jalebi">
    <ellipse className="w-white" cx="50" cy="82" rx="42" ry="10" />
    <path d="M50 50C56 50 58 56 54 60C48 66 38 62 36 54C34 44 44 36 56 38C70 40 74 54 68 64C60 76 40 76 32 66C22 54 28 36 42 30C58 24 76 34 80 50" strokeWidth="11" />
    <path className="coil" d="M50 50C56 50 58 56 54 60C48 66 38 62 36 54C34 44 44 36 56 38C70 40 74 54 68 64C60 76 40 76 32 66C22 54 28 36 42 30C58 24 76 34 80 50" strokeWidth="7.4" style={{ stroke: '#F29B2E' }} />
    <path d="M42 34q6-3 12-2" stroke="#FFE7A8" strokeWidth="2" />
  </Svg>
);
const Chai = () => (
  <Svg label="chai">
    <path d="M40 14c-4 6 4 8 0 14M52 10c-4 6 4 8 0 14M64 14c-4 6 4 8 0 14" strokeWidth="1.8" />
    <path className="w-clay" d="M24 38H76L68 84C67 88 63 90 60 90H40C37 90 33 88 32 84Z" />
    <ellipse className="w-brown" cx="50" cy="38" rx="26" ry="6" />
    <path d="M30 56H70M33 70H67" strokeWidth="1.4" strokeDasharray="3 4" />
    <ellipse className="w-white" cx="50" cy="94" rx="30" ry="4" />
  </Svg>
);
const Rangoli = () => (
  <Svg label="rangoli">
    <circle className="w-white" cx="50" cy="50" r="44" />
    {[0, 45, 90, 135, 180, 225, 270, 315].map((a, i) => (
      <ellipse key={a} className={i % 2 ? 'w-gold' : 'w-pink'} cx="50" cy="24" rx="8" ry="15" transform={`rotate(${a} 50 50)`} />
    ))}
    {[22, 67, 112, 157, 202, 247, 292, 337].map((a) => (
      <circle key={a} className="w-teal" cx="50" cy="13" r="3" transform={`rotate(${a} 50 50)`} />
    ))}
    <circle className="w-red" cx="50" cy="50" r="9" />
    <circle className="w-gold" cx="50" cy="50" r="4" />
  </Svg>
);
const Samosa = () => (
  <Svg label="samosa">
    <path className="w-gold" d="M50 12L92 84H8Z" />
    <path d="M18 76L50 20M82 76L50 20M10 84h80" strokeWidth="1.4" strokeDasharray="1 6" />
    <path d="M30 68L50 36L70 68Z" strokeWidth="1.4" />
    <path d="M24 84q4-6 8 0t8 0t8 0t8 0t8 0t8 0t8 0" strokeWidth="1.6" />
    <circle className="w-sage" cx="82" cy="88" r="6" />
    <path className="w-red" d="M72 88h20" strokeWidth="2.4" />
  </Svg>
);
const GulabJamun = () => (
  <Svg label="jamun">
    <circle className="w-brown" cx="34" cy="54" r="13" />
    <circle className="w-brown" cx="66" cy="54" r="13" />
    <circle className="w-brown" cx="50" cy="40" r="13" />
    <path className="w-clay" d="M10 56C12 84 88 84 90 56Z" />
    <path d="M10 56H90" />
    <path d="M28 49q4-4 8-2M60 49q4-4 8-2M44 35q4-4 8-2" stroke="#FFE7A8" strokeWidth="2" />
    <path d="M30 70q20 8 40 0" strokeWidth="1.4" />
    <circle className="w-pink" cx="50" cy="28" r="2.6" />
  </Svg>
);
const Kite = () => (
  <Svg label="kite">
    <path className="w-pink" d="M50 6L82 38L50 70L18 38Z" />
    <path className="w-gold" d="M50 6L82 38H18Z" />
    <path d="M50 6V70M18 38H82" strokeWidth="1.4" />
    <path d="M50 70C42 78 58 84 48 92C42 98 54 98 50 100" />
    <path className="w-teal" d="M45 80l-5-3v6zM55 84l5-3v6zM47 92l-5-3v6z" strokeWidth="1.2" />
  </Svg>
);
const Dhol = () => (
  <Svg label="dhol">
    <path className="w-red" d="M14 34C28 28 72 28 86 34L82 70C70 76 30 76 18 70Z" />
    <ellipse className="w-cream" cx="14" cy="52" rx="6" ry="19" />
    <ellipse className="w-cream" cx="86" cy="52" rx="6" ry="19" />
    <path d="M24 32L32 72M38 30L44 74M56 30L56 74M68 30L62 74M76 32L70 72" strokeWidth="1.6" />
    <path className="w-gold" d="M20 40h60M20 62h60" strokeWidth="3" />
    <path d="M70 12L52 36M84 16L64 38" strokeWidth="2.6" />
    <circle className="w-gold" cx="70" cy="12" r="3.6" />
    <circle className="w-gold" cx="84" cy="16" r="3.6" />
  </Svg>
);
const Thali = () => (
  <Svg label="thali">
    <circle className="w-stone" cx="50" cy="52" r="44" />
    <circle cx="50" cy="52" r="38" strokeWidth="1.2" />
    <circle className="w-gold" cx="50" cy="30" r="10" />
    <circle className="w-red" cx="30" cy="48" r="10" />
    <circle className="w-sage" cx="70" cy="48" r="10" />
    <circle className="w-brown" cx="36" cy="72" r="10" />
    <circle className="w-white" cx="64" cy="72" r="11" />
    <circle className="w-cream" cx="50" cy="52" r="7" />
    <path d="M45 52h10" strokeWidth="1.4" />
  </Svg>
);
const Garland = () => (
  <Svg label="garland">
    <path d="M4 22C28 54 72 54 96 22" />
    {[[10, 30], [22, 41], [36, 48], [50, 50], [64, 48], [78, 41], [90, 30]].map(([x, y], i) => (
      <g key={`${x}${y}`}>
        <circle className={i % 2 ? 'w-gold' : 'w-red'} cx={x} cy={y} r="7" />
        <circle className="w-gold" cx={x} cy={y} r="2.6" />
      </g>
    ))}
    <path d="M50 58C48 72 54 80 50 92" strokeWidth="1.6" />
    <circle className="w-pink" cx="50" cy="90" r="5" />
  </Svg>
);
const Kandil = () => (
  <Svg label="kandil">
    <path d="M50 4V14" />
    <path className="w-gold" d="M50 14L72 40L50 66L28 40Z" />
    <path className="w-red" d="M50 14L60 40L50 66L40 40Z" />
    <path d="M28 40H72" strokeWidth="1.4" />
    <path className="w-pink" d="M50 66L38 80H62Z" />
    <path d="M44 80V92M50 80V96M56 80V92" strokeWidth="1.6" />
  </Svg>
);

/** The scenery set, in the order it repeats down the path. */
export const FESTIVE: ReadonlyArray<{ id: string; Art: () => ReactElement }> = [
  { id: 'diya', Art: Diya },
  { id: 'ladoo', Art: Ladoo },
  { id: 'kite', Art: Kite },
  { id: 'jalebi', Art: Jalebi },
  { id: 'rangoli', Art: Rangoli },
  { id: 'chai', Art: Chai },
  { id: 'samosa', Art: Samosa },
  { id: 'dhol', Art: Dhol },
  { id: 'jamun', Art: GulabJamun },
  { id: 'kandil', Art: Kandil },
  { id: 'thali', Art: Thali },
  { id: 'garland', Art: Garland },
];

/** A toran across the top: mango-leaf pennants and marigolds hung from a rope. */
export function Toran() {
  return (
    <svg className="toran" aria-hidden="true" focusable="false" preserveAspectRatio="none" viewBox="0 0 400 70" {...S} strokeWidth="1.6">
      <defs>
        <pattern id="toran-tile" width="80" height="70" patternUnits="userSpaceOnUse">
          <path d="M0 6C20 14 60 14 80 6" />
          <path className="w-sage" d="M8 10L20 40L32 12Z" />
          <path className="w-pink" d="M30 13L42 46L54 14Z" />
          <path className="w-gold" d="M52 13L64 42L76 11Z" />
          <circle className="w-red" cx="20" cy="46" r="5.5" />
          <circle className="w-gold" cx="20" cy="46" r="2" />
          <circle className="w-gold" cx="42" cy="54" r="5.5" />
          <circle className="w-red" cx="42" cy="54" r="2" />
          <circle className="w-red" cx="64" cy="48" r="5.5" />
          <circle className="w-gold" cx="64" cy="48" r="2" />
          <path d="M20 40V41M42 46V48M64 42V43" strokeWidth="1.2" />
        </pattern>
      </defs>
      <rect width="400" height="70" fill="url(#toran-tile)" stroke="none" />
    </svg>
  );
}

/** A row of lit diyas along the bottom. */
export function DiyaRow() {
  return (
    <svg className="diya-row" aria-hidden="true" focusable="false" preserveAspectRatio="none" viewBox="0 0 400 60" {...S} strokeWidth="1.5">
      <defs>
        <pattern id="diya-tile" width="80" height="60" patternUnits="userSpaceOnUse">
          <path className="w-gold" d="M40 36C32 28 36 20 40 10C44 20 48 28 40 36Z" />
          <path className="w-clay" d="M22 38C25 54 55 54 58 38C48 42 32 42 22 38Z" />
          <circle className="w-pink" cx="6" cy="50" r="3" />
          <circle className="w-teal" cx="74" cy="50" r="3" />
          <circle className="w-gold" cx="10" cy="40" r="2" />
          <circle className="w-gold" cx="70" cy="40" r="2" />
        </pattern>
      </defs>
      <rect width="400" height="60" fill="url(#diya-tile)" stroke="none" />
    </svg>
  );
}
