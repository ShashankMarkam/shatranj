/**
 * Sheru, the white tiger who guides every lesson. Five poses redrawn as vector shapes from
 * Shashank's canvas character sheet (white_tiger_character_sheet_html5_canvas.html), same
 * coordinates and colours: happy, thoughtful with glasses, serene side view, playful wink and
 * confident side smirk. The outfit colours and a hat can be swapped; the shapes stay the same.
 */
export const POSES = ['happy', 'thoughtful', 'serene', 'playful', 'confident'] as const;
export const OUTFITS = ['chuba', 'scholar', 'saffron', 'winter', 'festival'] as const;
export const HATS = ['none', 'cap', 'crown'] as const;
export type Pose = (typeof POSES)[number];
export type Outfit = (typeof OUTFITS)[number];
export type Hat = (typeof HATS)[number];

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

const POSE_VIEW = { happy: Happy, thoughtful: Thoughtful, serene: Serene, playful: Playful, confident: Confident } as const;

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

export interface SheruProps {
  pose?: Pose;
  outfit?: Outfit;
  hat?: Hat;
  /** Short description for screen readers; leave empty when Sheru is only decoration beside the text. */
  label?: string;
  size?: number;
  className?: string;
}

export function Sheru({ pose = 'happy', outfit = 'chuba', hat = 'none', label = '', size = 200, className }: SheruProps) {
  const p = PALETTE[outfit];
  const View = POSE_VIEW[pose];
  return (
    <svg className={className} width={size} height={(size * 208) / 160} viewBox="-80 -94 160 208" role={label ? 'img' : undefined} aria-label={label || undefined} aria-hidden={label ? undefined : true} focusable="false">
      <View p={p} />
      <HatArt hat={hat} p={p} />
    </svg>
  );
}
