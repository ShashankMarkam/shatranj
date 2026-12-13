import type { ReactNode } from 'react';

/**
 * Sheru, the white tiger who guides every lesson. Drawn as vector shapes so every outfit,
 * accessory, expression and prop can be mixed freely, takes the page's size and can be animated.
 * Style: thick dark outlines, flat colour, white fur with black stripes, blue eyes (see the two
 * character sheets from Shashank). The art is 300 x 330, head and shoulders, with a gesturing paw
 * on one side and a prop in the other paw.
 */
export const MOODS = ['happy', 'thinking', 'surprised', 'wink', 'proud', 'worried', 'cheer', 'oops'] as const;
export const OUTFITS = ['chuba', 'scholar', 'saffron', 'winter', 'festival'] as const;
export const GLASSES = ['none', 'on', 'head'] as const;
export const HATS = ['none', 'cap', 'crown'] as const;
export const PROPS = ['none', 'stick', 'pointer', 'scroll', 'wheel', 'bowl', 'magnifier', 'knight', 'book', 'lantern'] as const;
export const HANDS = ['none', 'wave', 'thumbs', 'point'] as const;
export type Mood = (typeof MOODS)[number];
export type Outfit = (typeof OUTFITS)[number];
export type Glasses = (typeof GLASSES)[number];
export type Hat = (typeof HATS)[number];
export type Prop = (typeof PROPS)[number];
export type Hand = (typeof HANDS)[number];

const INK = '#1C1B22';
const FUR = '#FFFFFF';
const SHADE = '#E6ECF2';
const PINK = '#E98B9E';
const NOSE = '#C46F7E';
const GREY = '#8C9AAB';
const BLUE = '#4F9CD8';
const W = 4; // outline width

interface Palette { robe: string; robeDark: string; trim: string; inner: string; sash: string; fur?: boolean }
const PALETTE: Record<Outfit, Palette> = {
  chuba: { robe: '#8E1F3A', robeDark: '#6D1730', trim: '#EAA93A', inner: '#F7E8C4', sash: '#2F5D9E' },
  scholar: { robe: '#2F6B5E', robeDark: '#24534A', trim: '#EBC84E', inner: '#FFF6E0', sash: '#C95F3B' },
  saffron: { robe: '#E58A2C', robeDark: '#C26F1B', trim: '#8E1F3A', inner: '#FFF1D6', sash: '#8E1F3A' },
  winter: { robe: '#3B4E8C', robeDark: '#2D3C6E', trim: '#EAA93A', inner: '#F7E8C4', sash: '#8E1F3A', fur: true },
  festival: { robe: '#7A3C98', robeDark: '#5E2D75', trim: '#F2C14B', inner: '#FDEBF3', sash: '#D9467A' },
};

const line = { stroke: INK, strokeWidth: W, strokeLinejoin: 'round', strokeLinecap: 'round' } as const;

/* ---------- face ---------- */

const HEAD = 'M150 52 C190 52 224 74 232 106 L250 122 L234 136 L250 154 L228 164 C222 200 190 216 150 216 C110 216 78 200 72 164 L50 154 L66 136 L50 122 L68 106 C76 74 110 52 150 52 Z';

function Ear({ side }: { side: 1 | -1 }) {
  const f = (x: number) => (side === 1 ? x : 300 - x);
  return (
    <g>
      <path d={`M${f(222)} 92 C${f(240)} 52 ${f(226)} 28 ${f(196)} 40 C${f(180)} 46 ${f(174)} 62 ${f(174)} 76 Z`} fill={INK} {...line} />
      <path d={`M${f(214)} 88 C${f(226)} 60 ${f(216)} 46 ${f(198)} 52 C${f(188)} 58 ${f(186)} 70 ${f(186)} 80 Z`} fill={SHADE} stroke="none" />
      <path d={`M${f(208)} 82 C${f(214)} 66 ${f(208)} 58 ${f(200)} 62 C${f(196)} 66 ${f(196)} 74 ${f(196)} 80 Z`} fill="#F4C5CF" stroke="none" />
    </g>
  );
}

function Stripes() {
  const mirror = (d: string) => <path d={d} fill={INK} />;
  return (
    <g>
      {/* forehead: one in the middle, two curved either side */}
      <path d="M150 54 C142 66 142 84 150 100 C158 84 158 66 150 54 Z" fill={INK} />
      <path d="M126 58 C114 68 114 88 126 100 C130 86 130 72 126 58 Z" fill={INK} />
      <path d="M174 58 C186 68 186 88 174 100 C170 86 170 72 174 58 Z" fill={INK} />
      {/* cheeks, right then left: three bold stripes each */}
      {mirror('M234 104 C212 104 194 112 182 126 C202 120 220 120 238 124 Z')}
      {mirror('M240 136 C218 136 202 142 190 152 C208 148 226 148 242 154 Z')}
      {mirror('M228 164 C212 164 200 170 192 178 C206 176 218 176 230 180 Z')}
      {mirror('M66 104 C88 104 106 112 118 126 C98 120 80 120 62 124 Z')}
      {mirror('M60 136 C82 136 98 142 110 152 C92 148 74 148 58 154 Z')}
      {mirror('M72 164 C88 164 100 170 108 178 C94 176 82 176 70 180 Z')}
    </g>
  );
}

function Whiskers() {
  const s = { stroke: '#7B8794', strokeWidth: 1.8, fill: 'none', strokeLinecap: 'round' } as const;
  return (
    <g {...s}>
      <path d="M196 170 L248 162" /><path d="M196 176 L250 178" /><path d="M198 182 L244 192" />
      <path d="M104 170 L52 162" /><path d="M104 176 L50 178" /><path d="M102 182 L56 192" />
    </g>
  );
}

function Nose() {
  return <path d="M139 150 Q150 143 161 150 Q157 160 150 163 Q143 160 139 150 Z" fill={NOSE} stroke={INK} strokeWidth={3} strokeLinejoin="round" />;
}

/** Open eye: narrow and heavy-lidded, blue iris, one small shine. `look` shifts the gaze. */
function Eye({ x, y = 130, r = 1, look = [0, 0] }: { x: number; y?: number; r?: number; look?: [number, number] }) {
  const side = x < 150 ? -1 : 1;
  return (
    <g>
      <ellipse cx={x} cy={y} rx={14.5 * r} ry={12 * r} fill="#fff" stroke={INK} strokeWidth={3.5} />
      <circle cx={x + look[0] * 3} cy={y + 1 + look[1] * 3} r={9 * r} fill={BLUE} />
      <circle cx={x + look[0] * 3.5} cy={y + 1 + look[1] * 3.5} r={4.6 * r} fill="#12202C" />
      <circle cx={x - 3 * r + look[0] * 2} cy={y - 3 * r + look[1] * 2} r={2.2 * r} fill="#fff" />
      <path d={`M${x - 16 * r} ${y - 3 * r} Q${x} ${y - 17 * r} ${x + 16 * r} ${y - 3 * r}`} fill="none" stroke={INK} strokeWidth={5.5} strokeLinecap="round" />
      <path d={`M${x - 11 * r} ${y + 12 * r} Q${x} ${y + 17 * r} ${x + 11 * r} ${y + 12 * r}`} fill="none" stroke="#8C9AAB" strokeWidth={2.4} strokeLinecap="round" />
      <path d={`M${x + side * 17 * r} ${y - 2} L${x + side * 26 * r} ${y - 6} M${x + side * 17 * r} ${y + 3} L${x + side * 27 * r} ${y + 5}`} stroke="#8C9AAB" strokeWidth={2.2} strokeLinecap="round" />
    </g>
  );
}
const eyeShut = (x: number, up = true) => <path d={up ? `M${x - 15} 132 Q${x} 118 ${x + 15} 132` : `M${x - 15} 126 Q${x} 140 ${x + 15} 126`} fill="none" stroke={INK} strokeWidth={5.5} strokeLinecap="round" />;
const brow = (d: string) => <path d={d} fill="none" stroke={INK} strokeWidth={8} strokeLinecap="round" />;

const SMILE = 'M150 166 L150 172 M150 172 Q136 186 120 176 M150 172 Q164 186 180 176';
const OPEN = 'M122 174 Q150 172 178 174 Q172 204 150 206 Q128 204 122 174 Z';

function Mouth({ kind }: { kind: 'smile' | 'open' | 'o' | 'flat' | 'frown' | 'grin' }) {
  const k = { fill: 'none', stroke: INK, strokeWidth: 3.5, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  if (kind === 'open')
    return (
      <g>
        <path d={OPEN} fill="#8E2230" stroke={INK} strokeWidth={3.5} strokeLinejoin="round" />
        <path d="M134 190 Q150 180 166 190 Q160 204 150 204 Q140 204 134 190 Z" fill="#F08A9B" />
        <path d="M128 175 L134 186 L140 174 Z" fill="#fff" stroke={INK} strokeWidth={1.6} /><path d="M172 175 L166 186 L160 174 Z" fill="#fff" stroke={INK} strokeWidth={1.6} />
        <path d="M150 166 L150 172" {...k} />
      </g>
    );
  if (kind === 'grin')
    return (
      <g>
        <path d="M120 174 Q150 168 180 174 Q176 198 150 198 Q124 198 120 174 Z" fill="#8E2230" stroke={INK} strokeWidth={3.5} strokeLinejoin="round" />
        <path d="M126 176 L133 186 L140 175 Z" fill="#fff" stroke={INK} strokeWidth={1.6} /><path d="M174 176 L167 186 L160 175 Z" fill="#fff" stroke={INK} strokeWidth={1.6} />
        <path d="M150 166 L150 172" {...k} />
      </g>
    );
  if (kind === 'o')
    return (
      <g>
        <ellipse cx={150} cy={184} rx={11} ry={14} fill="#8E2230" stroke={INK} strokeWidth={3.5} />
        <path d="M150 166 L150 171" {...k} />
      </g>
    );
  if (kind === 'flat') return <path d="M150 166 L150 172 M136 180 Q150 184 164 180" {...k} />;
  if (kind === 'frown') return <path d="M150 166 L150 172 M134 186 Q150 174 166 186" {...k} />;
  return <path d={SMILE} {...k} />;
}

function Expression({ mood }: { mood: Mood }) {
  switch (mood) {
    case 'thinking':
      return (<g>{brow('M98 104 Q116 96 134 104')}{brow('M166 96 Q184 86 202 96')}<Eye x={118} look={[1, -1]} /><Eye x={182} look={[1, -1]} /><Mouth kind="flat" /></g>);
    case 'surprised':
      return (<g>{brow('M98 98 Q116 88 134 98')}{brow('M166 98 Q184 88 202 98')}<Eye x={118} r={1.12} /><Eye x={182} r={1.12} /><Mouth kind="o" /></g>);
    case 'wink':
      return (<g>{brow('M98 106 Q116 98 134 106')}{eyeShut(118)}<Eye x={182} />{brow('M166 104 Q184 96 202 104')}<Mouth kind="grin" /></g>);
    case 'proud':
      return (<g>{brow('M98 108 Q116 102 134 108')}{brow('M166 108 Q184 102 202 108')}{eyeShut(118)}{eyeShut(182)}<Mouth kind="smile" /></g>);
    case 'worried':
      return (<g>{brow('M98 108 Q112 100 134 98')}{brow('M166 98 Q188 100 202 108')}<Eye x={118} look={[0, 0.5]} /><Eye x={182} look={[0, 0.5]} /><Mouth kind="frown" /></g>);
    case 'cheer':
      return (<g>{brow('M98 100 Q116 92 134 100')}{brow('M166 100 Q184 92 202 100')}{eyeShut(118)}{eyeShut(182)}<Mouth kind="open" /></g>);
    case 'oops':
      return (<g>{brow('M98 100 Q112 106 134 100')}{brow('M166 100 Q188 106 202 100')}{eyeShut(118, false)}{eyeShut(182, false)}<Mouth kind="grin" /><path d="M64 118 q4 8 0 12 q-4 -4 0 -12z" fill="#7CC4F0" stroke={INK} strokeWidth={2} /></g>);
    default:
      return (<g>{brow('M98 106 Q116 98 134 106')}{brow('M166 106 Q184 98 202 106')}<Eye x={118} /><Eye x={182} /><Mouth kind="open" /></g>);
  }
}

/** Laugh lines from the nose and two wrinkles across the brow: he is a wise old tiger. */
function Wrinkles() {
  const w = { fill: 'none', stroke: GREY, strokeWidth: 2.6, strokeLinecap: 'round' } as const;
  return (
    <g {...w}>
      <path d="M128 158 Q116 172 120 190" /><path d="M172 158 Q184 172 180 190" />
      <path d="M126 84 Q150 76 174 84" /><path d="M132 92 Q150 86 168 92" />
    </g>
  );
}

const MOUSTACHE = 'M150 163 C160 158 178 158 194 166 C206 172 210 182 204 190 C196 184 188 180 178 178 C166 176 156 174 150 172 Z';
function Moustache() {
  return (
    <g>
      <path d={MOUSTACHE} fill="#F4F6F9" stroke={INK} strokeWidth={3.5} strokeLinejoin="round" />
      <path d="M150 163 C140 158 122 158 106 166 C94 172 90 182 96 190 C104 184 112 180 122 178 C134 176 144 174 150 172 Z" fill="#F4F6F9" stroke={INK} strokeWidth={3.5} strokeLinejoin="round" />
      <path d="M160 166 Q180 168 196 180 M162 171 Q178 174 190 184 M140 166 Q120 168 104 180 M138 171 Q122 174 110 184" fill="none" stroke={GREY} strokeWidth={2} strokeLinecap="round" />
    </g>
  );
}

/** A beard that hangs below the chin. Drawn before the head so only the part past the chin shows. */
function Beard() {
  return (
    <g>
      <path d="M108 188 C100 228 124 260 150 266 C176 260 200 228 192 188 Z" fill="#F4F6F9" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
      <path d="M126 222 Q130 240 138 252 M150 226 L150 258 M174 222 Q170 240 162 252" fill="none" stroke={GREY} strokeWidth={2.4} strokeLinecap="round" />
    </g>
  );
}

/* ---------- accessories ---------- */

function GlassesOn() {
  const g = { fill: 'rgba(190,225,245,0.35)', stroke: '#8A6A2F', strokeWidth: 4 } as const;
  return (<g><circle cx={118} cy={128} r={25} {...g} /><circle cx={182} cy={128} r={25} {...g} /><path d="M143 126 Q150 120 157 126" fill="none" stroke="#8A6A2F" strokeWidth={4} /><path d="M93 124 L72 116 M207 124 L228 116" stroke="#8A6A2F" strokeWidth={4} strokeLinecap="round" /><path d="M102 116 Q110 110 120 112" stroke="#fff" strokeWidth={3} fill="none" strokeLinecap="round" /></g>);
}
function GlassesHead() {
  const g = { fill: 'rgba(190,225,245,0.45)', stroke: '#8A6A2F', strokeWidth: 3.5 } as const;
  return (<g><circle cx={126} cy={64} r={19} {...g} /><circle cx={174} cy={64} r={19} {...g} /><path d="M144 62 Q150 57 156 62" fill="none" stroke="#8A6A2F" strokeWidth={3.5} /></g>);
}
function Cap({ robe }: { robe: string }) {
  return (<g><path d="M92 74 C98 36 202 36 208 74 C180 66 120 66 92 74 Z" fill={robe} {...line} /><path d="M90 76 C120 64 180 64 210 76 C208 90 196 92 190 90 C170 82 130 82 110 90 C104 92 92 90 90 76 Z" fill="#fff" stroke={INK} strokeWidth={3.5} strokeLinejoin="round" /><circle cx={150} cy={38} r={7} fill="#EAA93A" {...line} strokeWidth={3} /></g>);
}
function Crown() {
  return (<g><path d="M104 66 L112 36 L130 54 L150 28 L170 54 L188 36 L196 66 Z" fill="#F2C14B" {...line} strokeWidth={3.5} /><circle cx={150} cy={30} r={4.5} fill="#D9467A" stroke={INK} strokeWidth={2} /><circle cx={112} cy={38} r={3.5} fill="#4F9CD8" stroke={INK} strokeWidth={2} /><circle cx={188} cy={38} r={3.5} fill="#4F9CD8" stroke={INK} strokeWidth={2} /><rect x={104} y={62} width={92} height={9} rx={3} fill="#E8A93B" {...line} strokeWidth={3.5} /></g>);
}

/* ---------- body ---------- */

function Body({ p }: { p: Palette }) {
  return (
    <g>
      <path d="M34 330 C34 258 90 226 150 216 C210 226 266 258 266 330 Z" fill={p.robe} {...line} />
      <path d="M34 330 C34 296 48 276 66 262 L92 330 Z" fill={p.robeDark} stroke="none" />
      <path d="M112 218 L150 262 L188 218 Z" fill={p.inner} {...line} strokeWidth={3.5} />
      <path d="M96 232 L150 262 L214 330 L180 330 L124 270 Z" fill={p.trim} {...line} strokeWidth={3.5} />
      <path d="M40 296 L260 296 L262 316 L38 316 Z" fill={p.sash} {...line} strokeWidth={3.5} />
      <path d="M170 316 L166 330 M180 316 L178 330 M190 316 L190 330" stroke={p.trim} strokeWidth={4} strokeLinecap="round" />
      <circle cx={172} cy={248} r={4} fill={p.trim} stroke={INK} strokeWidth={2.5} />
      {p.fur && <path d="M84 232 C100 216 124 214 150 224 C176 214 200 216 216 232 C200 246 176 246 150 240 C124 246 100 246 84 232 Z" fill="#fff" {...line} strokeWidth={3.5} />}
    </g>
  );
}

function Scarf() {
  return (<g><path d="M104 214 C126 232 174 232 196 214 L204 238 C176 252 124 252 96 238 Z" fill="#fff" {...line} strokeWidth={3.5} /><path d="M160 242 L172 292 L148 288 Z" fill="#fff" {...line} strokeWidth={3.5} /><path d="M104 214 C126 232 174 232 196 214" fill="none" stroke="#EAA93A" strokeWidth={3} /></g>);
}

/* ---------- paws and props ---------- */

function Paw({ x, y, rot = 0, children }: { x: number; y: number; rot?: number; children?: ReactNode }) {
  return <g transform={`translate(${x} ${y}) rotate(${rot})`}>{children}</g>;
}
const fur = { fill: FUR, ...line, strokeWidth: 3.5 } as const;

/** A closed paw: four knuckle bumps, finger creases and a thumb that wraps the front. `up` raises the thumb or the index finger. */
function Fist({ up }: { up?: 'thumb' | 'index' }) {
  return (
    <g>
      {up === 'index' && <ellipse cx={-6} cy={-24} rx={6.5} ry={16} {...fur} />}
      {[-12, -4, 4, 12].map((x, i) => (up === 'index' && i === 1 ? null : <circle key={x} cx={x} cy={-11} r={6.5} {...fur} />))}
      <ellipse cx={0} cy={2} rx={20} ry={17} {...fur} />
      {up === 'thumb' && <ellipse cx={-10} cy={-18} rx={7} ry={15} transform="rotate(-8 -10 -18)" {...fur} />}
      <path d="M-8 -10 L-8 -2 M0 -12 L0 -2 M8 -10 L8 -2" stroke={INK} strokeWidth={2} strokeLinecap="round" fill="none" />
      {!up && <ellipse cx={-14} cy={4} rx={6} ry={9} transform="rotate(20 -14 4)" {...fur} />}
      {up === 'index' && <ellipse cx={-14} cy={6} rx={6} ry={8} transform="rotate(20 -14 6)" {...fur} />}
    </g>
  );
}

/** An open paw for waving: four fingers fanned out, a thumb, and pink pads. */
const palm = (
  <g>
    {[-26, -9, 9, 26].map((deg) => (
      <ellipse key={deg} cx={0} cy={-20} rx={6.5} ry={14} transform={`rotate(${deg} 0 2)`} {...fur} />
    ))}
    <ellipse cx={-17} cy={-2} rx={6.5} ry={12} transform="rotate(-52 -17 -2)" {...fur} />
    <ellipse cx={0} cy={2} rx={21} ry={19} {...fur} />
    <ellipse cx={0} cy={6} rx={9} ry={7} fill={PINK} />
    {[-13, -5, 5, 13].map((x, i) => <circle key={x} cx={x * 1.1} cy={-7 - (i === 1 || i === 2 ? 5 : 0)} r={3.6} fill={PINK} />)}
  </g>
);

/**
 * An arm: a sleeve that widens towards the wrist like the chuba's, with a fold line, ending in a gold cuff.
 * It runs from the shoulder to the wrist; the paw is drawn over its end.
 */
function Arm({ from, to, p }: { from: [number, number]; to: [number, number]; p: Palette }) {
  const [x1, y1] = from;
  const [x2, y2] = to;
  const len = Math.hypot(x2 - x1, y2 - y1) || 1;
  const nx = -(y2 - y1) / len;
  const ny = (x2 - x1) / len;
  const at = (t: number, half: number): string => `${(x1 + (x2 - x1) * t + nx * half).toFixed(1)} ${(y1 + (y2 - y1) * t + ny * half).toFixed(1)}`;
  const sleeve = `M${at(0, 19)} L${at(1, 25)} L${at(1, -25)} L${at(0, -19)} Z`;
  const cuff = `M${at(0.74, 24)} L${at(1, 25)} L${at(1, -25)} L${at(0.74, -24)} Z`;
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d={sleeve} fill={p.robe} stroke={INK} strokeWidth={W} />
      <path d={`M${at(0.1, -10)} L${at(0.6, -14)}`} stroke={p.robeDark} strokeWidth={4} fill="none" />
      <path d={cuff} fill={p.trim} stroke={INK} strokeWidth={3.5} />
    </g>
  );
}

function HandGesture({ hand, p }: { hand: Hand; p: Palette }) {
  if (hand === 'none') return null;
  const arm = <Arm from={[82, 262]} to={[54, 214]} p={p} />;
  if (hand === 'wave') return (<g>{arm}<Paw x={50} y={190} rot={-14}><g transform="scale(1.25)">{palm}</g></Paw></g>);
  if (hand === 'thumbs') return (<g>{arm}<Paw x={50} y={196} rot={-8}><g transform="scale(1.25)"><Fist up="thumb" /></g></Paw></g>);
  return (<g>{arm}<Paw x={50} y={196} rot={-12}><g transform="scale(1.25)"><Fist up="index" /></g></Paw></g>);
}

const wood = '#8A5A33';
function PropArt({ prop }: { prop: Prop }) {
  const stroke = { stroke: INK, strokeWidth: 3.5, strokeLinejoin: 'round', strokeLinecap: 'round' } as const;
  switch (prop) {
    case 'stick':
      return (<g transform="translate(236 248)"><path d="M-2 -150 C-10 -130 4 -110 -4 -90 C-12 -70 4 -50 -2 -20 L0 70 L10 70 L10 -20 C16 -50 2 -70 10 -90 C16 -110 4 -130 8 -150 Z" fill={wood} {...stroke} /><circle cx={4} cy={-150} r={8} fill={wood} {...stroke} /><path d="M2 -120 L8 -118 M0 -60 L8 -58" stroke="#5E3B1F" strokeWidth={2} /></g>);
    case 'pointer':
      return (<g transform="translate(236 244) rotate(32)"><rect x={-4} y={-120} width={8} height={130} rx={4} fill={wood} {...stroke} /><circle cx={0} cy={-122} r={6} fill="#D9467A" {...stroke} strokeWidth={3} /></g>);
    case 'scroll':
      return (<g transform="translate(232 246) rotate(-12)"><rect x={-40} y={-24} width={80} height={48} rx={6} fill="#F4E2B6" {...stroke} /><ellipse cx={-40} cy={0} rx={8} ry={24} fill="#E2C98F" {...stroke} /><ellipse cx={40} cy={0} rx={8} ry={24} fill="#E2C98F" {...stroke} /><path d="M-24 -8 L20 -8 M-24 2 L26 2 M-24 12 L8 12" stroke="#8A6A2F" strokeWidth={3} strokeLinecap="round" /><path d="M-4 -24 L-4 24" stroke="#C8453B" strokeWidth={5} /></g>);
    case 'wheel':
      return (<g transform="translate(234 236)"><path d="M0 -4 L0 56" stroke={wood} strokeWidth={9} strokeLinecap="round" /><path d="M0 -4 L0 56" stroke={INK} strokeWidth={13} strokeLinecap="round" opacity={0.0} /><g transform="translate(0 -34)"><rect x={-18} y={-22} width={36} height={44} rx={8} fill="#E5B13A" {...stroke} /><path d="M-18 -8 L18 -8 M-18 6 L18 6" stroke={INK} strokeWidth={2.5} /><path d="M-12 -22 L0 -34 L12 -22 Z" fill="#E5B13A" {...stroke} /><circle cx={0} cy={0} r={5} fill="#C8453B" stroke={INK} strokeWidth={2} /></g><path d="M20 -34 Q36 -26 30 -10" fill="none" stroke={INK} strokeWidth={2.5} /><circle cx={32} cy={-8} r={5} fill="#C8453B" {...stroke} strokeWidth={2.5} /></g>);
    case 'bowl':
      return (<g transform="translate(232 258)"><path d="M-34 -10 L34 -10 C32 24 12 34 0 34 C-12 34 -32 24 -34 -10 Z" fill="#9B6A3F" {...stroke} /><ellipse cx={0} cy={-10} rx={34} ry={8} fill="#C9A06A" {...stroke} /><ellipse cx={0} cy={-10} rx={24} ry={5} fill="#7A4A25" stroke="none" /></g>);
    case 'magnifier':
      return (<g transform="translate(234 244) rotate(24)"><path d="M0 6 L0 70" stroke={wood} strokeWidth={9} strokeLinecap="round" /><circle cx={0} cy={-26} r={30} fill="rgba(190,225,245,0.45)" stroke="#8A6A2F" strokeWidth={6} /><path d="M-16 -34 Q-10 -46 4 -46" fill="none" stroke="#fff" strokeWidth={4} strokeLinecap="round" /></g>);
    case 'knight':
      return (<g transform="translate(236 240)"><path d="M-22 40 L22 40 L20 28 L-20 28 Z" fill="#2B2D3A" {...stroke} /><path d="M-18 28 C-22 6 -14 -22 4 -34 L8 -46 L14 -34 C26 -26 24 -4 20 28 Z" fill="#2B2D3A" {...stroke} /><circle cx={6} cy={-24} r={3} fill="#fff" /><path d="M-12 -4 C-2 -6 4 -2 6 6" stroke="#fff" strokeWidth={2.5} fill="none" strokeLinecap="round" /></g>);
    case 'book':
      return (<g transform="translate(232 252) rotate(-8)"><rect x={-34} y={-30} width={68} height={60} rx={5} fill="#3A66B0" {...stroke} /><rect x={-34} y={-30} width={10} height={60} rx={3} fill="#2B4E8C" {...stroke} strokeWidth={3} /><rect x={-14} y={-16} width={36} height={8} rx={2} fill="#F2C14B" /><path d="M-14 4 L22 4 M-14 14 L10 14" stroke="#F4E2B6" strokeWidth={3} strokeLinecap="round" /></g>);
    case 'lantern':
      return (<g transform="translate(234 244)"><path d="M0 -20 L0 -44" stroke={INK} strokeWidth={3} /><path d="M-26 -20 L26 -20 L20 -12 L-20 -12 Z" fill="#8E1F3A" {...stroke} /><rect x={-22} y={-12} width={44} height={50} rx={10} fill="#F6B53B" {...stroke} /><path d="M-22 6 L22 6 M-8 -12 L-8 38 M8 -12 L8 38" stroke="#C47A12" strokeWidth={2.5} /><path d="M-20 38 L20 38 L14 46 L-14 46 Z" fill="#8E1F3A" {...stroke} /></g>);
    default:
      return null;
  }
}

/** The right arm: hangs at the side, or reaches out to a paw that closes round the prop. */
function PropPaw({ prop, p }: { prop: Prop; p: Palette }) {
  const at: Record<Prop, [number, number]> = { none: [236, 292], stick: [242, 284], pointer: [240, 274], scroll: [238, 278], wheel: [238, 284], bowl: [236, 272], magnifier: [240, 282], knight: [238, 280], book: [236, 280], lantern: [238, 280] };
  const [x, y] = at[prop];
  return (
    <g>
      <Arm from={[218, 258]} to={[x - 2, y - 8]} p={p} />
      <Paw x={x} y={y + 6}>
        <Fist />
      </Paw>
    </g>
  );
}

/* ---------- Sheru ---------- */

export interface SheruProps {
  mood?: Mood;
  outfit?: Outfit;
  glasses?: Glasses;
  hat?: Hat;
  scarf?: boolean;
  prop?: Prop;
  hand?: Hand;
  /** Short description for screen readers; leave empty when Sheru is only decoration beside the text. */
  label?: string;
  size?: number;
  className?: string;
}

export function Sheru({ mood = 'happy', outfit = 'chuba', glasses = 'none', hat = 'none', scarf = false, prop = 'none', hand = 'none', label = '', size = 200, className }: SheruProps) {
  const p = PALETTE[outfit];
  const propBehind = prop === 'stick' || prop === 'pointer' || prop === 'wheel';
  return (
    <svg className={className} width={size} height={(size * 330) / 300} viewBox="0 0 300 330" role={label ? 'img' : undefined} aria-label={label || undefined} aria-hidden={label ? undefined : true} focusable="false">
      {propBehind && <PropArt prop={prop} />}
      <Body p={p} />
      {scarf && <Scarf />}
      <PropPaw prop={prop} p={p} />
      {!propBehind && <PropArt prop={prop} />}
      <Ear side={-1} /><Ear side={1} />
      <Beard />
      <path d={HEAD} fill={FUR} {...line} />
      <path d="M72 164 C86 190 112 206 150 208 C118 196 92 184 72 164 Z M228 164 C214 190 188 206 150 208 C182 196 208 184 228 164 Z" fill={SHADE} stroke="none" />
      <Stripes />
      <Whiskers />
      <Nose />
      <Wrinkles />
      <Expression mood={mood} />
      <Moustache />
      {glasses === 'on' && <GlassesOn />}
      {glasses === 'head' && <GlassesHead />}
      {hat === 'cap' && <Cap robe={p.robe} />}
      {hat === 'crown' && <Crown />}
      <HandGesture hand={hand} p={p} />
    </svg>
  );
}
