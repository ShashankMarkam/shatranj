import { useId, type ReactNode } from 'react';

/* Profile animals: our own, drawn like marker over watercolour. The colour sits a little off the line and bleeds; the line wobbles. */
const INK = '#3A2117';
const NOSE = '#2A150D';
const TONGUE = '#E9603F';

const line = { fill: 'none', stroke: INK, strokeWidth: 4.2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
const L = ({ d }: { d: string }) => <path d={d} {...line} />;
const Eyes = ({ y = 46, dx = 13 }: { y?: number; dx?: number }) => <>{[50 - dx, 50 + dx].map((x) => <ellipse key={x} cx={x} cy={y} rx="3" ry="4" fill={INK} />)}</>;
const Nose = ({ y = 62, rx = 13, ry = 8.5 }: { y?: number; rx?: number; ry?: number }) => <><ellipse cx="50" cy={y} rx={rx} ry={ry} fill={NOSE} /><path d={`M${50 - rx / 2} ${y - ry / 2}q3 -2 6 -1`} stroke="#fff" strokeWidth="2" strokeLinecap="round" fill="none" opacity=".7" /></>;
const Tongue = ({ y = 76 }: { y?: number }) => <><path d={`M44 ${y}c-1 14 13 14 12 0z`} fill={TONGUE} stroke={INK} strokeWidth="3" strokeLinejoin="round" /><path d={`M50 ${y + 2}v6`} stroke={INK} strokeWidth="1.5" strokeLinecap="round" /></>;
const HEAD = 'M24 40C24 24 36 18 50 18s26 6 26 22c4 8 6 20 2 28-6 12-18 13-28 13s-22-1-28-13c-4-8-2-20 2-28z';

/** Each animal: the colour washed in first, then the marker line and face over it. */
const ART: Record<string, { wash: [string, string][]; ink: ReactNode }> = {
  kamal: { // puppy
    wash: [['#F0B465', HEAD], ['#A8603A', 'M27 28C14 26 8 40 12 58c6 4 14-6 15-30zM73 28c13-2 19 12 15 30-6 4-14-6-15-30z']],
    ink: <><L d="M27 30C32 20 42 18 50 18s18 2 23 12M22 56c-4 18 10 25 28 25s32-7 28-25" /><L d="M27 28C14 26 8 40 12 58c6 4 13-4 15-22M73 28c13-2 19 12 15 30-6 4-13-4-15-22" /><Eyes /><Nose /><Tongue /></>,
  },
  ghoda: { // horse
    wash: [['#C98555', 'M32 30c6-10 30-10 36 0l6 34c0 14-12 20-24 20s-24-6-24-20z'], ['#6B3A24', 'M42 12c14-2 22 8 16 24-6-6-12-8-18-4z'], ['#F3D7B0', 'M30 66c4-10 36-10 40 0 0 12-10 18-20 18s-20-6-20-18z']],
    ink: <><L d="M32 30L26 10l16 14M68 30l6-20-16 14" /><L d="M32 30c-4 14-6 26-6 34 0 14 12 20 24 20s24-6 24-20c0-8-2-20-6-34" /><L d="M42 24c4-10 16-10 16 0M48 16c6 4 6 12 4 18" /><Eyes y={46} dx={15} /><ellipse cx="42" cy="68" rx="4" ry="6" fill={NOSE} /><ellipse cx="58" cy="68" rx="4" ry="6" fill={NOSE} /><Tongue y={79} /></>,
  },
  diya: { // cat
    wash: [['#F29A45', HEAD], ['#FFE8C4', 'M34 60c6-8 26-8 32 0 2 14-8 18-16 18s-18-4-16-18z']],
    ink: <><L d="M24 42L20 14l20 8M76 42l4-28-20 8" /><L d="M40 22c6-3 14-3 20 0M22 44c-6 24 8 37 28 37s34-13 28-37" /><L d="M46 22v8M54 22v8M8 56l15 4M8 68l15-2M92 56l-15 4M92 68l-15-2" /><Eyes /><Nose y={61} rx={8} ry={6} /><L d="M38 70c6 6 10 4 12-1 2 5 6 7 12 1" /></>,
  },
  patang: { // rabbit
    wash: [['#F7EFE6', HEAD], ['#F2A7B5', 'M35 8c6-2 9 8 8 20-4 2-8 0-10-6-2-7-1-12 2-14zM65 8c-6-2-9 8-8 20 4 2 8 0 10-6 2-7 1-12-2-14z']],
    ink: <><L d="M34 28C26 14 28 3 36 4s10 14 10 24M66 28C74 14 72 3 64 4S54 18 54 28" /><L d="M24 40c-8 26 2 41 26 41s34-15 26-41c-6-16-46-16-52 0z" /><Eyes /><Nose y={60} rx={7} ry={5} /><L d="M50 65v6M41 74c4 4 9 0 9-3 0 3 5 7 9 3" /><path d="M46 75h8v8h-8z" fill="#fff" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" /></>,
  },
  chai: { // bear
    wash: [['#A96C45', HEAD], ['#A96C45', 'M16 30a12 12 0 1 0 24 0 12 12 0 1 0-24 0zM60 30a12 12 0 1 0 24 0 12 12 0 1 0-24 0z'], ['#F1CFA4', 'M30 62c4-14 36-14 40 0 2 14-10 18-20 18s-22-4-20-18z']],
    ink: <><L d="M27 34C16 36 12 18 24 15s18 6 14 10M73 34c11 2 15-16 3-19s-18 6-14 10" /><L d="M36 22c8-5 20-5 28 0M24 40c-10 24-2 41 26 41s36-17 26-41" /><Eyes y={44} /><Nose y={61} rx={12} ry={8} /><L d="M50 69v5M42 74q8 6 16 0" /></>,
  },
  kitaab: { // owl
    wash: [['#8E6BB8', HEAD], ['#FFF3D6', 'M24 46a14 14 0 1 0 28 0 14 14 0 1 0-28 0zM48 46a14 14 0 1 0 28 0 14 14 0 1 0-28 0z']],
    ink: <><L d="M26 36L18 12l22 10M74 36l8-24-22 10M22 46c-6 22 6 36 28 36s34-14 28-36" /><circle cx="37" cy="46" r="13" {...line} /><circle cx="63" cy="46" r="13" {...line} /><circle cx="38" cy="47" r="5" fill={NOSE} /><circle cx="62" cy="47" r="5" fill={NOSE} /><path d="M43 58h14l-7 13z" fill="#F2B04C" stroke={INK} strokeWidth="3.4" strokeLinejoin="round" /></>,
  },
  crown: { // lion
    wash: [['#D9762B', 'M50 8c12-4 18 6 24 10 12 2 14 14 14 22 8 10 4 20-2 26 0 14-12 18-20 18-6 8-24 8-32 0-8 0-20-4-20-18-6-6-10-16-2-26 0-8 2-20 14-22 6-4 12-14 24-10z'], ['#FFD27A', 'M29 40c4-20 38-20 42 0 6 22-6 36-21 36S23 62 29 40z']],
    ink: <><L d="M50 8l-8 8-12-2-4 12-12 4 3 12-9 10 9 9-2 13 13 3 6 12 13-3 7 8 7-8 13 3 6-12 13-3-2-13 9-9-9-10 3-12-12-4-4-12-12 2z" /><L d="M30 38c4-22 36-22 40 0 6 22-4 37-20 37S24 60 30 38z" /><Eyes y={43} dx={11} /><Nose y={57} rx={10} ry={7} /><Tongue y={66} /></>,
  },
  rook: { // elephant
    wash: [['#9FB4CC', HEAD], ['#9FB4CC', 'M26 28C8 20 2 40 8 56c6 8 16 2 20-6zM74 28c18-8 24 12 18 28-6 8-16 2-20-6z'], ['#F2B8C2', 'M22 34c-10-4-12 10-8 18 4 4 8 0 10-4zM78 34c10-4 12 10 8 18-4 4-8 0-10-4z']],
    ink: <><L d="M27 28C8 18 0 40 8 56c4 8 14 6 20-4M73 28c19-10 27 12 19 28-4 8-14 6-20-4" /><L d="M30 24c10-10 30-10 40 0 6 10 6 26 2 36M28 60c-4-10-4-26 2-36" /><L d="M40 56c0 14 0 26 10 30 8 2 14-4 10-10M60 56c0 8 0 14-2 18" /><Eyes y={44} dx={12} /></>,
  },
  bishop: { // panda
    wash: [['#FBF6EE', HEAD], ['#3D3440', 'M16 28a11 11 0 1 0 22 0 11 11 0 1 0-22 0zM62 28a11 11 0 1 0 22 0 11 11 0 1 0-22 0zM30 38c8-6 16 2 12 12-4 9-16 9-18 2s0-10 6-14zM70 38c-8-6-16 2-12 12 4 9 16 9 18 2s0-10-6-14z']],
    ink: <><L d="M36 22c8-5 20-5 28 0M24 40c-10 24-2 41 26 41s36-17 26-41" /><circle cx="36" cy="46" r="3.4" fill="#fff" /><circle cx="64" cy="46" r="3.4" fill="#fff" /><Nose y={61} rx={10} ry={7} /><Tongue y={70} /></>,
  },
  pawn: { // frog
    wash: [['#8FC65A', 'M14 52c0-14 14-20 36-20s36 6 36 20-12 30-36 30-36-16-36-30z'], ['#8FC65A', 'M18 30a14 14 0 1 0 28 0 14 14 0 1 0-28 0zM54 30a14 14 0 1 0 28 0 14 14 0 1 0-28 0z'], ['#F5A3A3', 'M20 60a7 4 0 1 0 14 0 7 4 0 1 0-14 0zM66 60a7 4 0 1 0 14 0 7 4 0 1 0-14 0z']],
    ink: <><L d="M20 40C12 24 24 12 36 16s14 14 10 18c3-1 5-1 8 0-4-4-2-14 10-18s24 8 16 24c6 6 8 26-8 36-12 8-32 8-44 0-16-10-14-30-8-36z" /><circle cx="32" cy="30" r="5.5" fill={NOSE} /><circle cx="68" cy="30" r="5.5" fill={NOSE} /><L d="M28 56q22 22 44 0" /><Tongue y={66} /></>,
  },
  surya: { // fox
    wash: [['#E86F2D', 'M14 14l24 12h24l24-12-4 34c6 8 0 18-10 22L50 86 28 70C18 66 12 56 18 48z'], ['#FFF6E8', 'M19 56c12-4 22 0 31 8 9-8 19-12 31-8-4 10-10 14-18 18L50 85 37 74c-8-4-14-8-18-18z']],
    ink: <><L d="M14 12l24 13c8-3 16-3 24 0l24-13-4 34c8 10 0 20-9 24L50 87 27 70c-9-4-17-14-9-24z" /><Eyes y={48} dx={15} /><Nose y={70} rx={9} ry={6.5} /></>,
  },
  chand: { // koala
    wash: [['#A9AEC0', HEAD], ['#A9AEC0', 'M8 34a18 18 0 1 0 36 0 18 18 0 1 0-36 0zM56 34a18 18 0 1 0 36 0 18 18 0 1 0-36 0z'], ['#F6D9D9', 'M15 34a9 9 0 1 0 18 0 9 9 0 1 0-18 0zM67 34a9 9 0 1 0 18 0 9 9 0 1 0-18 0z']],
    ink: <><L d="M26 48C6 52 2 28 14 21s28-2 24 6M74 48c20 4 24-20 12-27s-28-2-24 6" /><L d="M36 23c8-4 20-4 28 0M24 46c-8 22 2 35 26 35s34-13 26-35" /><Eyes y={46} dx={15} /><Nose y={60} rx={9} ry={13} /><L d="M42 76q8 5 16 0" /></>,
  },
  kalash: { // piglet
    wash: [['#F4A9B4', HEAD], ['#E9808F', 'M32 62c0-14 36-14 36 0s-36 14-36 0z']],
    ink: <><L d="M27 32L18 14l22 9M73 32l9-18-22 9M22 48c-6 22 8 34 28 34s34-12 28-34M40 23c6-3 14-3 20 0" /><ellipse cx="50" cy="62" rx="17" ry="11" {...line} /><ellipse cx="44" cy="62" rx="3" ry="4.5" fill={NOSE} /><ellipse cx="56" cy="62" rx="3" ry="4.5" fill={NOSE} /><Eyes y={43} dx={14} /></>,
  },
  talwar: { // penguin
    wash: [['#41506E', HEAD], ['#FBF6EE', 'M30 42c4-14 18-12 20-2 2-10 16-12 20 2 8 24-6 38-20 38S22 66 30 42z']],
    ink: <><L d="M24 40C24 24 36 16 50 16s26 8 26 24c8 24-2 41-26 41S16 64 24 40z" /><L d="M46 16q2-10 10-10" /><Eyes y={46} /><path d="M38 57h24L50 70z" fill="#F2B04C" stroke={INK} strokeWidth="3.4" strokeLinejoin="round" /></>,
  },
};

export default function AnimalArt({ id, size }: { id: string; size: number }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const a = ART[id] ?? ART.kamal;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true" focusable="false">
      <defs>
        <filter id={`w${uid}`} x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency=".07" numOctaves="3" seed="4" /><feDisplacementMap in="SourceGraphic" scale="7" /></filter>
        <filter id={`m${uid}`} x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".12" numOctaves="2" seed="9" /><feDisplacementMap in="SourceGraphic" scale="2.2" /></filter>
      </defs>
      <g filter={`url(#w${uid})`} transform="translate(1.5 2)">
        {a.wash.map(([fill, d], i) => <g key={i}><path d={d} fill={fill} opacity=".9" /><path d={d} fill="none" stroke={fill} strokeWidth="5" opacity=".35" /></g>)}
      </g>
      <g filter={`url(#m${uid})`}>{a.ink}</g>
    </svg>
  );
}
