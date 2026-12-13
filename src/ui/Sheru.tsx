/**
 * Sheru, the white tiger who guides every lesson. Five poses redrawn as vector shapes from
 * Shashank's canvas character sheet (white_tiger_character_sheet_html5_canvas.html), same
 * coordinates and colours: happy, thoughtful with glasses, serene side view, playful wink and
 * confident side smirk, plus four more faces in the same style (surprised, worried, cheering, oops).
 * Outfit colours, a hat, glasses, a scarf, a prop in the right paw and a gesture with the left can be
 * mixed freely. Props and gestures use a torso and arms drawn in the older coordinates, scaled to fit.
 */
export const POSES = ['happy', 'thoughtful', 'serene', 'playful', 'confident', 'surprised', 'worried', 'cheer', 'oops'] as const;
export const PROPS = ['none', 'stick', 'pointer', 'scroll', 'wheel', 'bowl', 'magnifier', 'knight', 'book', 'lantern'] as const;
export const HANDS = ['none', 'wave', 'thumbs', 'point'] as const;
export const OUTFITS = ['chuba', 'scholar', 'saffron', 'winter', 'festival'] as const;
export const HATS = ['none', 'cap', 'crown'] as const;
export type Pose = (typeof POSES)[number];
export type Outfit = (typeof OUTFITS)[number];
export type Hat = (typeof HATS)[number];
export type Prop = (typeof PROPS)[number];
export type Hand = (typeof HANDS)[number];

const INK = '#1E1E24';
const FUR = '#FFFFFF';
const SHADE = '#DCE2EC';
const EAR = '#E8ECF2';
const BLUE = '#2A85D6';
const PUPIL = '#101820';
const NOSE = '#F28B9C';
const MOUTH = '#8C1D2B';
const TONGUE = '#F2798F';
const FRAME = '#4A3525';

interface Palette { robe: string; trim: string; inner: string; clasp: string }
const PALETTE: Record<Outfit, Palette> = {
  chuba: { robe: '#8C2430', trim: '#E3A83B', inner: '#F4E6C8', clasp: '#B88328' },
  scholar: { robe: '#2F6B5E', trim: '#EBC84E', inner: '#FFF6E0', clasp: '#8A6A2F' },
  saffron: { robe: '#E58A2C', trim: '#8C2430', inner: '#FFF1D6', clasp: '#B88328' },
  winter: { robe: '#3B4E8C', trim: '#E3A83B', inner: '#F4E6C8', clasp: '#B88328' },
  festival: { robe: '#7A3C98', trim: '#F2C14B', inner: '#FDEBF3', clasp: '#B88328' },
};

const stroke = (w: number) => ({ stroke: INK, strokeWidth: w, strokeLinejoin: 'round', strokeLinecap: 'round' }) as const;
const line = (w: number) => ({ fill: 'none', ...stroke(w) }) as const;

/* ---------- shared parts ---------- */

function Eye({ cx, cy, rx, ry, off = 0 }: { cx: number; cy: number; rx: number; ry: number; off?: number }) {
  return (
    <g>
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={INK} />
      <ellipse cx={cx} cy={cy + 1} rx={rx * 0.8} ry={ry * 0.83} fill={BLUE} />
      <circle cx={cx + off} cy={cy + 1} r={rx * 0.5} fill={PUPIL} />
      <circle cx={cx - rx * 0.3 + off * 0.5} cy={cy - ry * 0.3} r={rx * 0.3} fill="#fff" />
      <circle cx={cx + rx * 0.3 + off * 0.5} cy={cy + ry * 0.25} r={rx * 0.15} fill="#fff" />
    </g>
  );
}

function Nose() {
  return (
    <g>
      <path d="M-10 8 Q0 5 10 8 Q6 18 0 19 Q-6 18 -10 8 Z" fill={NOSE} {...stroke(2.5)} />
      <path d="M-18 18 Q-35 15 -48 19 M-18 24 Q-36 25 -46 31 M18 18 Q35 15 48 19 M18 24 Q36 25 46 31" {...line(2)} />
    </g>
  );
}

function Collar({ p }: { p: Palette }) {
  return (
    <g>
      <path d="M-52 62 Q0 52 52 62 L62 92 Q0 112 -62 92 Z" fill={p.inner} {...stroke(3.5)} />
      <path d="M38 60 L62 92 Q10 108 -38 99 L18 58 Z" fill={p.robe} {...stroke(3.5)} />
      <path d="M32 59 L-32 100 L-42 98 L22 57 Z" fill={p.trim} {...stroke(3)} />
      <path d="M-18 68 L-6 75" fill="none" stroke={p.clasp} strokeWidth={3} strokeLinecap="round" />
      <circle cx={-12} cy={71.5} r={3} fill={p.trim} {...stroke(1.5)} />
    </g>
  );
}

function SideCollar({ p }: { p: Palette }) {
  return (
    <g>
      <path d="M-25 60 L35 60 L48 92 Q10 104 -32 95 Z" fill={p.robe} {...stroke(3.5)} />
      <path d="M-25 60 L35 60 L38 68 L-28 68 Z" fill={p.trim} {...stroke(3)} />
    </g>
  );
}

function FrontHead() {
  return (
    <g>
      <path d="M-46 -42 C-62 -68 -32 -82 -20 -58 Z" fill={INK} {...stroke(3.5)} />
      <path d="M-42 -45 C-52 -62 -33 -71 -24 -56 Z" fill={EAR} />
      <path d="M46 -42 C62 -68 32 -82 20 -58 Z" fill={INK} {...stroke(3.5)} />
      <path d="M42 -45 C52 -62 33 -71 24 -56 Z" fill={EAR} />
      <path d="M0 -64 C28 -64 48 -48 52 -24 L62 -18 L54 -8 L65 2 L54 12 L60 22 C48 44 26 56 0 56 C-26 56 -48 44 -60 22 L-54 12 L-65 2 L-54 -8 L-62 -18 L-52 -24 C-48 -48 -28 -64 0 -64 Z" fill={FUR} {...stroke(4)} />
      <path d="M-40 42 Q0 56 40 42 Q20 58 0 58 Q-20 58 -40 42 Z" fill={SHADE} />
      <g fill={INK}>
        <path d="M-16 -54 Q0 -48 16 -54 Q0 -43 -16 -54" />
        <path d="M-22 -44 Q0 -37 22 -44 Q0 -32 -22 -44" />
        <path d="M-12 -34 Q0 -29 12 -34 Q0 -25 -12 -34" />
        <path d="M0 -62 L-2 -30 L2 -30 Z" />
        <path d="M-52 -16 Q-38 -12 -30 -4 Q-42 -8 -54 -8" />
        <path d="M-56 2 Q-40 4 -30 12 Q-44 10 -54 10" />
        <path d="M52 -16 Q38 -12 30 -4 Q42 -8 54 -8" />
        <path d="M56 2 Q40 4 30 12 Q44 10 54 10" />
      </g>
    </g>
  );
}

function SideHead() {
  return (
    <g>
      <path d="M5 -62 C35 -62 54 -40 52 -10 L60 -2 L50 8 L56 18 C45 42 20 54 -12 52 C-25 51 -34 45 -36 36 C-45 36 -50 28 -46 20 C-55 18 -58 8 -52 2 L-42 -15 C-36 -45 -18 -62 5 -62 Z" fill={FUR} {...stroke(4)} />
      <path d="M10 -46 C12 -72 36 -74 34 -46 Z" fill={INK} {...stroke(3.5)} />
      <path d="M14 -48 C16 -64 30 -66 29 -48 Z" fill={EAR} />
      <g fill={INK}>
        <path d="M-22 -42 Q-8 -40 -2 -34 Q-12 -34 -26 -36" />
        <path d="M-12 -54 Q2 -50 8 -44 Q-2 -45 -16 -48" />
        <path d="M48 -14 Q32 -12 24 -4 Q36 -4 50 -6" />
        <path d="M50 6 Q34 8 24 16 Q36 16 52 14" />
        <path d="M42 26 Q26 26 16 32 Q28 34 40 32" />
      </g>
      <path d="M-52 2 Q-44 2 -43 10 Q-50 13 -54 8 Z" fill={NOSE} {...stroke(2.5)} />
    </g>
  );
}

/* ---------- the five poses ---------- */

function Happy({ p }: { p: Palette }) {
  return (
    <g>
      <Collar p={p} />
      <FrontHead />
      <path d="M-32 -22 Q-22 -28 -12 -22 M32 -22 Q22 -28 12 -22" {...line(3.5)} />
      <Eye cx={-22} cy={-6} rx={10} ry={12} />
      <Eye cx={22} cy={-6} rx={10} ry={12} />
      <path d="M-18 24 Q0 28 18 24 Q16 44 0 44 Q-16 44 -18 24 Z" fill={MOUTH} {...stroke(2.5)} />
      <path d="M-10 38 Q0 32 10 38 Q6 44 0 44 Q-6 44 -10 38 Z" fill={TONGUE} />
      <path d="M-13 25 L-9 25 L-11 31 Z M13 25 L9 25 L11 31 Z" fill="#fff" />
      <path d="M0 19 L0 24 M-18 24 Q-8 27 0 23 Q8 27 18 24" {...line(3.5)} />
      <Nose />
    </g>
  );
}

function Thoughtful({ p }: { p: Palette }) {
  const lens = { fill: 'rgba(210, 240, 255, 0.25)', stroke: FRAME, strokeWidth: 3.5 } as const;
  return (
    <g>
      <Collar p={p} />
      <g transform="translate(-4 0)"><FrontHead /></g>
      <path d="M-38 -20 Q-28 -25 -18 -21 M22 -24 Q12 -29 2 -23" {...line(3.5)} />
      <Eye cx={-28} cy={-5} rx={9} ry={11} off={-1} />
      <Eye cx={12} cy={-5} rx={10} ry={12} off={-1} />
      <path d="M-22 25 Q-8 34 8 25 M-8 19 L-8 28" {...line(2.8)} />
      <g transform="translate(-8 0)"><Nose /></g>
      <circle cx={-28} cy={-4} r={17} {...lens} />
      <circle cx={12} cy={-4} r={18} {...lens} />
      <path d="M-11 -5 Q-5 -9 0 -5 M30 -6 L50 -12" fill="none" stroke={FRAME} strokeWidth={3.5} strokeLinecap="round" />
    </g>
  );
}

function Serene({ p }: { p: Palette }) {
  return (
    <g>
      <SideCollar p={p} />
      <SideHead />
      <path d="M-28 -8 Q-18 0 -8 -8" {...line(3.5)} />
      <path d="M-26 -20 Q-18 -25 -10 -20" {...line(3)} />
      <path d="M-46 21 Q-32 25 -22 18" {...line(2.8)} />
    </g>
  );
}

function Playful({ p }: { p: Palette }) {
  return (
    <g>
      <Collar p={p} />
      <g transform="translate(4 0)"><FrontHead /></g>
      <path d="M-22 -24 Q-12 -29 -2 -23 M38 -20 Q28 -26 18 -20" {...line(3.5)} />
      <path d="M-22 -4 Q-12 -14 -2 -4" {...line(4)} />
      <Eye cx={28} cy={-5} rx={9} ry={11} off={1} />
      <path d="M-10 24 Q8 28 24 24 Q20 43 6 43 Q-8 43 -10 24 Z" fill={MOUTH} {...stroke(2.5)} />
      <path d="M-3 37 Q6 32 15 37 Q11 43 6 43 Q1 43 -3 37 Z" fill={TONGUE} />
      <path d="M-5 25 L-1 25 L-3 30 Z M19 25 L15 25 L17 30 Z" fill="#fff" />
      <path d="M8 19 L8 24" {...line(2.5)} />
      <g transform="translate(8 0)"><Nose /></g>
    </g>
  );
}

function Confident({ p }: { p: Palette }) {
  return (
    <g transform="scale(-1 1)">
      <SideCollar p={p} />
      <SideHead />
      <path d="M-30 -16 L-10 -22" {...line(4)} />
      <Eye cx={-20} cy={-8} rx={6} ry={9} off={-2} />
      <path d="M-46 21 Q-32 23 -20 18 Q-24 30 -44 28 Z" fill="#fff" {...stroke(2.5)} />
      <path d="M-36 21 L-36 28 M-28 20 L-28 27" {...line(1.8)} />
    </g>
  );
}

function Surprised({ p }: { p: Palette }) {
  return (
    <g>
      <Collar p={p} />
      <FrontHead />
      <path d="M-34 -30 Q-22 -38 -10 -30 M34 -30 Q22 -38 10 -30" {...line(3.5)} />
      <Eye cx={-22} cy={-6} rx={11} ry={13} />
      <Eye cx={22} cy={-6} rx={11} ry={13} />
      <ellipse cx={0} cy={36} rx={8} ry={11} fill={MOUTH} {...stroke(2.5)} />
      <path d="M0 19 L0 25" {...line(3)} />
      <Nose />
    </g>
  );
}

function Worried({ p }: { p: Palette }) {
  return (
    <g>
      <Collar p={p} />
      <FrontHead />
      <path d="M-36 -16 Q-24 -22 -10 -30 M36 -16 Q24 -22 10 -30" {...line(3.5)} />
      <Eye cx={-22} cy={-4} rx={10} ry={12} />
      <Eye cx={22} cy={-4} rx={10} ry={12} />
      <path d="M-14 36 Q0 26 14 36 M0 19 L0 27" {...line(3)} />
      <Nose />
    </g>
  );
}

function Cheer({ p }: { p: Palette }) {
  return (
    <g>
      <Collar p={p} />
      <FrontHead />
      <path d="M-32 -22 Q-22 -28 -12 -22 M32 -22 Q22 -28 12 -22" {...line(3.5)} />
      <path d="M-33 -3 Q-22 -17 -11 -3 M11 -3 Q22 -17 33 -3" {...line(4)} />
      <path d="M-20 22 Q0 26 20 22 Q18 48 0 48 Q-18 48 -20 22 Z" fill={MOUTH} {...stroke(2.5)} />
      <path d="M-11 41 Q0 33 11 41 Q6 48 0 48 Q-6 48 -11 41 Z" fill={TONGUE} />
      <path d="M-14 23 L-10 23 L-12 30 Z M14 23 L10 23 L12 30 Z" fill="#fff" />
      <path d="M0 19 L0 24" {...line(3)} />
      <Nose />
    </g>
  );
}

function Oops({ p }: { p: Palette }) {
  return (
    <g>
      <Collar p={p} />
      <FrontHead />
      <path d="M-34 -22 Q-22 -16 -10 -22 M34 -22 Q22 -16 10 -22" {...line(3.5)} />
      <path d="M-33 -8 Q-22 4 -11 -8 M11 -8 Q22 4 33 -8" {...line(4)} />
      <path d="M-16 30 Q0 24 16 30 Q8 42 0 42 Q-8 42 -16 30 Z" fill={MOUTH} {...stroke(2.5)} />
      <path d="M-9 31 L-6 31 L-7.5 36 Z M9 31 L6 31 L7.5 36 Z" fill="#fff" />
      <path d="M0 19 L0 25" {...line(3)} />
      <Nose />
      <path d="M-62 -26 q6 10 0 16 q-6 -6 0 -16 Z" fill="#7CC4F0" {...stroke(2)} />
    </g>
  );
}

const POSE_VIEW = { happy: Happy, thoughtful: Thoughtful, serene: Serene, playful: Playful, confident: Confident, surprised: Surprised, worried: Worried, cheer: Cheer, oops: Oops } as const;

/** A woolly cap or a crown, set on top of the head. */
function HatArt({ hat, p }: { hat: Hat; p: Palette }) {
  if (hat === 'cap')
    return (
      <g>
        <path d="M-36 -50 C-34 -92 34 -92 36 -50 C18 -58 -18 -58 -36 -50 Z" fill={p.robe} {...stroke(3.5)} />
        <path d="M-38 -48 C-18 -58 18 -58 38 -48 C38 -38 30 -36 26 -38 C12 -44 -12 -44 -26 -38 C-30 -36 -38 -38 -38 -48 Z" fill="#fff" {...stroke(3)} />
        <circle cx={0} cy={-86} r={6} fill={p.trim} {...stroke(2.5)} />
      </g>
    );
  if (hat === 'crown')
    return (
      <g>
        <path d="M-32 -56 L-28 -84 L-14 -70 L0 -92 L14 -70 L28 -84 L32 -56 Z" fill="#F2C14B" {...stroke(3.5)} />
        <rect x={-32} y={-58} width={64} height={8} rx={3} fill="#E8A93B" {...stroke(3)} />
        <circle cx={0} cy={-86} r={3.5} fill="#D9467A" {...stroke(1.8)} />
      </g>
    );
  return null;
}

/** Glasses for the front faces. */
function Glasses() {
  const lens = { fill: 'rgba(210, 240, 255, 0.25)', stroke: FRAME, strokeWidth: 3.5 } as const;
  return (
    <g>
      <circle cx={-22} cy={-6} r={16} {...lens} />
      <circle cx={22} cy={-6} r={16} {...lens} />
      <path d="M-6 -7 Q0 -11 6 -7 M-38 -8 L-54 -14 M38 -8 L54 -14" fill="none" stroke={FRAME} strokeWidth={3.5} strokeLinecap="round" />
    </g>
  );
}

/* Torso, arms, paws, props and scarf. They were drawn on a 300 x 330 sheet with the head at (150, 130),
   so they sit in a group that scales and moves that sheet onto the head's own coordinates. */
const K = 0.72;
const o = (w: number) => stroke(w / K);

function Old({ children }: { children: React.ReactNode }) {
  return <g transform={`scale(${K}) translate(-150 -130)`}>{children}</g>;
}

function Torso({ p }: { p: Palette }) {
  return (
    <Old>
      <path d="M34 330 C34 258 90 226 150 216 C210 226 266 258 266 330 Z" fill={p.robe} {...o(3.6)} />
      <path d="M40 296 L260 296 L262 316 L38 316 Z" fill={p.trim} {...o(3)} />
    </Old>
  );
}

function Scarf() {
  return (
    <Old>
      <path d="M104 214 C126 232 174 232 196 214 L204 238 C176 252 124 252 96 238 Z" fill="#fff" {...o(3)} />
      <path d="M160 242 L172 292 L148 288 Z" fill="#fff" {...o(3)} />
      <path d="M104 214 C126 232 174 232 196 214" fill="none" stroke="#E3A83B" strokeWidth={3 / K} />
    </Old>
  );
}

const fur = { fill: FUR, ...o(3) } as const;

/** A closed paw: four knuckle bumps, finger creases and a thumb. `up` raises the thumb or the index finger. */
function Fist({ up }: { up?: 'thumb' | 'index' }) {
  return (
    <g>
      {up === 'index' && <ellipse cx={-6} cy={-24} rx={6.5} ry={16} {...fur} />}
      {[-12, -4, 4, 12].map((x, i) => (up === 'index' && i === 1 ? null : <circle key={x} cx={x} cy={-11} r={6.5} {...fur} />))}
      <ellipse cx={0} cy={2} rx={20} ry={17} {...fur} />
      {up === 'thumb' && <ellipse cx={-10} cy={-18} rx={7} ry={15} transform="rotate(-8 -10 -18)" {...fur} />}
      <path d="M-8 -10 L-8 -2 M0 -12 L0 -2 M8 -10 L8 -2" stroke={INK} strokeWidth={1.8 / K} strokeLinecap="round" fill="none" />
      {up !== 'thumb' && <ellipse cx={-14} cy={5} rx={6} ry={9} transform="rotate(20 -14 5)" {...fur} />}
    </g>
  );
}

/** An open paw for waving: four fingers fanned out, a thumb and pink pads. */
function Palm() {
  return (
    <g>
      {[-26, -9, 9, 26].map((deg) => <ellipse key={deg} cx={0} cy={-20} rx={6.5} ry={14} transform={`rotate(${deg} 0 2)`} {...fur} />)}
      <ellipse cx={-17} cy={-2} rx={6.5} ry={12} transform="rotate(-52 -17 -2)" {...fur} />
      <ellipse cx={0} cy={2} rx={21} ry={19} {...fur} />
      <ellipse cx={0} cy={6} rx={9} ry={7} fill={NOSE} />
      {[-13, -5, 5, 13].map((x, i) => <circle key={x} cx={x * 1.1} cy={-7 - (i === 1 || i === 2 ? 5 : 0)} r={3.6} fill={NOSE} />)}
    </g>
  );
}

/** A sleeve that widens towards the wrist, with a fold line and a cuff. The paw is drawn over its end. */
function Arm({ from, to, p }: { from: [number, number]; to: [number, number]; p: Palette }) {
  const [x1, y1] = from;
  const [x2, y2] = to;
  const len = Math.hypot(x2 - x1, y2 - y1) || 1;
  const nx = -(y2 - y1) / len;
  const ny = (x2 - x1) / len;
  const at = (t: number, half: number): string => `${(x1 + (x2 - x1) * t + nx * half).toFixed(1)} ${(y1 + (y2 - y1) * t + ny * half).toFixed(1)}`;
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d={`M${at(0, 19)} L${at(1, 25)} L${at(1, -25)} L${at(0, -19)} Z`} fill={p.robe} {...o(3.2)} />
      <path d={`M${at(0.1, -10)} L${at(0.6, -14)}`} stroke="#000" strokeOpacity={0.25} strokeWidth={4} fill="none" />
      <path d={`M${at(0.74, 24)} L${at(1, 25)} L${at(1, -25)} L${at(0.74, -24)} Z`} fill={p.trim} {...o(2.8)} />
    </g>
  );
}

const HOLD: Record<Prop, [number, number]> = { none: [236, 292], stick: [242, 284], pointer: [240, 274], scroll: [238, 278], wheel: [238, 284], bowl: [236, 272], magnifier: [240, 282], knight: [238, 280], book: [236, 280], lantern: [238, 280] };

/** The left arm, raised in a gesture. */
function GestureArm({ hand, p }: { hand: Hand; p: Palette }) {
  if (hand === 'none') return null;
  return (
    <Old>
      <Arm from={[82, 262]} to={[54, 214]} p={p} />
      <g transform="translate(50 192) rotate(-12) scale(1.25)">{hand === 'wave' ? <Palm /> : <Fist up={hand === 'thumbs' ? 'thumb' : 'index'} />}</g>
    </Old>
  );
}

/** The right arm: hangs at the side, or reaches out to the prop. Its paw is drawn after the prop so it grips it. */
function HoldArm({ prop, p, mirror }: { prop: Prop; p: Palette; mirror?: boolean }) {
  const [x, y] = HOLD[prop];
  return (
    <Old>
      <g transform={mirror ? 'translate(300 0) scale(-1 1)' : undefined}><Arm from={[218, 258]} to={[x - 2, y - 8]} p={p} /></g>
    </Old>
  );
}

function HoldPaw({ prop }: { prop: Prop }) {
  const [x, y] = HOLD[prop];
  return (
    <Old>
      <g transform={`translate(${x} ${y + 6})`}>{prop === 'none' ? <ellipse cx={0} cy={0} rx={19} ry={17} {...fur} /> : <Fist />}</g>
    </Old>
  );
}

const wood = '#8A5A33';
function PropArt({ prop }: { prop: Prop }) {
  const st = o(3.2);
  switch (prop) {
    case 'stick':
      return (<g transform="translate(236 248)"><path d="M-2 -150 C-10 -130 4 -110 -4 -90 C-12 -70 4 -50 -2 -20 L0 70 L10 70 L10 -20 C16 -50 2 -70 10 -90 C16 -110 4 -130 8 -150 Z" fill={wood} {...st} /><circle cx={4} cy={-150} r={8} fill={wood} {...st} /><path d="M2 -120 L8 -118 M0 -60 L8 -58" stroke="#5E3B1F" strokeWidth={2} /></g>);
    case 'pointer':
      return (<g transform="translate(236 244) rotate(32)"><rect x={-4} y={-120} width={8} height={130} rx={4} fill={wood} {...st} /><circle cx={0} cy={-122} r={6} fill="#D9467A" {...st} /></g>);
    case 'scroll':
      return (<g transform="translate(232 246) rotate(-12)"><rect x={-40} y={-24} width={80} height={48} rx={6} fill="#F4E2B6" {...st} /><ellipse cx={-40} cy={0} rx={8} ry={24} fill="#E2C98F" {...st} /><ellipse cx={40} cy={0} rx={8} ry={24} fill="#E2C98F" {...st} /><path d="M-24 -8 L20 -8 M-24 2 L26 2 M-24 12 L8 12" stroke="#8A6A2F" strokeWidth={3} strokeLinecap="round" /><path d="M-4 -24 L-4 24" stroke="#C8453B" strokeWidth={5} /></g>);
    case 'wheel':
      return (<g transform="translate(234 236)"><path d="M0 -4 L0 56" stroke={wood} strokeWidth={9} strokeLinecap="round" /><g transform="translate(0 -34)"><rect x={-18} y={-22} width={36} height={44} rx={8} fill="#E5B13A" {...st} /><path d="M-18 -8 L18 -8 M-18 6 L18 6" stroke={INK} strokeWidth={2.5} /><path d="M-12 -22 L0 -34 L12 -22 Z" fill="#E5B13A" {...st} /><circle cx={0} cy={0} r={5} fill="#C8453B" stroke={INK} strokeWidth={2} /></g><path d="M20 -34 Q36 -26 30 -10" fill="none" stroke={INK} strokeWidth={2.5} /><circle cx={32} cy={-8} r={5} fill="#C8453B" {...st} /></g>);
    case 'bowl':
      return (<g transform="translate(232 258)"><path d="M-34 -10 L34 -10 C32 24 12 34 0 34 C-12 34 -32 24 -34 -10 Z" fill="#9B6A3F" {...st} /><ellipse cx={0} cy={-10} rx={34} ry={8} fill="#C9A06A" {...st} /><ellipse cx={0} cy={-10} rx={24} ry={5} fill="#7A4A25" stroke="none" /></g>);
    case 'magnifier':
      return (<g transform="translate(234 244) rotate(24)"><path d="M0 6 L0 70" stroke={wood} strokeWidth={9} strokeLinecap="round" /><circle cx={0} cy={-26} r={30} fill="rgba(190,225,245,0.45)" stroke="#8A6A2F" strokeWidth={6} /><path d="M-16 -34 Q-10 -46 4 -46" fill="none" stroke="#fff" strokeWidth={4} strokeLinecap="round" /></g>);
    case 'knight':
      return (<g transform="translate(236 240)"><path d="M-22 40 L22 40 L20 28 L-20 28 Z" fill="#2B2D3A" {...st} /><path d="M-18 28 C-22 6 -14 -22 4 -34 L8 -46 L14 -34 C26 -26 24 -4 20 28 Z" fill="#2B2D3A" {...st} /><circle cx={6} cy={-24} r={3} fill="#fff" /><path d="M-12 -4 C-2 -6 4 -2 6 6" stroke="#fff" strokeWidth={2.5} fill="none" strokeLinecap="round" /></g>);
    case 'book':
      return (<g transform="translate(232 252) rotate(-8)"><rect x={-34} y={-30} width={68} height={60} rx={5} fill="#3A66B0" {...st} /><rect x={-34} y={-30} width={10} height={60} rx={3} fill="#2B4E8C" {...st} /><rect x={-14} y={-16} width={36} height={8} rx={2} fill="#F2C14B" /><path d="M-14 4 L22 4 M-14 14 L10 14" stroke="#F4E2B6" strokeWidth={3} strokeLinecap="round" /></g>);
    case 'lantern':
      return (<g transform="translate(234 244)"><path d="M0 -20 L0 -44" stroke={INK} strokeWidth={3} /><path d="M-26 -20 L26 -20 L20 -12 L-20 -12 Z" fill="#8C2430" {...st} /><rect x={-22} y={-12} width={44} height={50} rx={10} fill="#F6B53B" {...st} /><path d="M-22 6 L22 6 M-8 -12 L-8 38 M8 -12 L8 38" stroke="#C47A12" strokeWidth={2.5} /><path d="M-20 38 L20 38 L14 46 L-14 46 Z" fill="#8C2430" {...st} /></g>);
    default:
      return null;
  }
}

export interface SheruProps {
  pose?: Pose;
  outfit?: Outfit;
  hat?: Hat;
  /** Round glasses on the front faces (the thoughtful pose always has them). */
  glasses?: boolean;
  scarf?: boolean;
  /** Held in the right paw. Adds a torso and arms. */
  prop?: Prop;
  /** A gesture with the left paw. Adds a torso and arms. */
  hand?: Hand;
  /** Short description for screen readers; leave empty when Sheru is only decoration beside the text. */
  label?: string;
  size?: number;
  className?: string;
}

const GLASSES_POSES: readonly Pose[] = ['happy', 'surprised', 'worried', 'cheer', 'oops'];

export function Sheru({ pose = 'happy', outfit = 'chuba', hat = 'none', glasses = false, scarf = false, prop = 'none', hand = 'none', label = '', size = 200, className }: SheruProps) {
  const p = PALETTE[outfit];
  const View = POSE_VIEW[pose];
  const body = prop !== 'none' || hand !== 'none';
  const behind = prop === 'stick' || prop === 'pointer' || prop === 'wheel';
  const box = body ? { x: -100, h: 246, w: 200 } : { x: -80, h: 208, w: 160 };
  return (
    <svg className={className} width={size} height={(size * box.h) / box.w} viewBox={`${box.x} -94 ${box.w} ${box.h}`} role={label ? 'img' : undefined} aria-label={label || undefined} aria-hidden={label ? undefined : true} focusable="false">
      {body && <Torso p={p} />}
      {body && behind && <Old><PropArt prop={prop} /></Old>}
      {body && <HoldArm prop={prop} p={p} />}
      {body && hand === 'none' && <HoldArm prop="none" p={p} mirror />}
      <GestureArm hand={hand} p={p} />
      <View p={p} />
      {glasses && GLASSES_POSES.includes(pose) && <Glasses />}
      {scarf && <Scarf />}
      {body && !behind && <Old><PropArt prop={prop} /></Old>}
      {body && <HoldPaw prop={prop} />}
      {body && hand === 'none' && <Old><g transform="translate(300 0) scale(-1 1)"><g transform={`translate(${HOLD.none[0]} ${HOLD.none[1] + 6})`}><ellipse cx={0} cy={0} rx={19} ry={17} {...fur} /></g></g></Old>}
      <HatArt hat={hat} p={p} />
    </svg>
  );
}
