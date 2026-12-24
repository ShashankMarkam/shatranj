import type { ReactNode } from 'react';

/* Flat badge pictures: one bold object per achievement, one shade darker for depth, no outlines.
   Every object is drawn round (0, 0) inside a radius of about 20; StampPicture puts it on the seal. */
const GOLD = '#FFC64B', GOLD2 = '#E69A1F', CREAM = '#FFF3DA', SAND = '#EBCB96', PINK = '#FF8FB1', PINK2 = '#D9547F', MINT = '#6FD9B4', MINT2 = '#2FA786';
const SKY = '#8FC1FF', SKY2 = '#4F86D9', RED = '#FF6B57', RED2 = '#C9402F', INK = '#23294A';

const rnd = (n: number) => Math.round(n * 100) / 100;
export const star = (x: number, y: number, r: number, n = 5, k = 0.46) =>
  `${Array.from({ length: n * 2 }, (_, i) => { const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2; const q = i % 2 ? r * k : r; return `${i ? 'L' : 'M'}${rnd(x + q * Math.cos(a))} ${rnd(y + q * Math.sin(a))}`; }).join('')}Z`;
const Star = ({ x = 0, y = 0, r = 6, c = CREAM }: { x?: number; y?: number; r?: number; c?: string }) => <path d={star(x, y, r)} fill={c} />;
const Dot = ({ x, y, r, c }: { x: number; y: number; r: number; c: string }) => <circle cx={x} cy={y} r={r} fill={c} />;
const Box = ({ x, y, w, h, c, r = 1.500 }: { x: number; y: number; w: number; h: number; c: string; r?: number }) => <rect x={x} y={y} width={w} height={h} rx={r} fill={c} />;
const P = ({ d, c }: { d: string; c: string }) => <path d={d} fill={c} />;
const Line = ({ d, c, w = 3 }: { d: string; c: string; w?: number }) => <path d={d} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />;

/* chess pieces as flat silhouettes, feet at y = 18 */
const BASE = (c: string) => <><Box x={-12} y={13} w={24} h={6} c={c} r={2} /><Box x={-9} y={8} w={18} h={6} c={c} /></>;
const pawn = (c: string, d: string) => <><P d="M-9 10C-5 4 -4 0 -4 -4H4C4 0 5 4 9 10Z" c={c} /><Dot x={0} y={-9} r={7} c={c} /><Box x={-7.500} y={-5} w={15} h={3.500} c={d} />{BASE(d)}</>;
const knight = (c: string, d: string) => <><P d="M-8 10C-9 1 -4 -3 1 -6L-10 -3L-14 -7L-4 -17L-2 -21L2 -17C11 -15 14 -4 9 10Z" c={c} /><Dot x={0} y={-12} r={1.600} c={INK} />{BASE(d)}</>;
const rook = (c: string, d: string) => <><P d="M-12 -18H-7V-14H-3V-18H3V-14H7V-18H12V-9L8 -6L10 10H-10L-8 -6L-12 -9Z" c={c} /><Box x={-9} y={-7} w={18} h={3} c={d} />{BASE(d)}</>;
const queen = (c: string, d: string) => <><P d="M-8 10L-15 -13L-6 -3L-5 -17L0 -5L5 -17L6 -3L15 -13L8 10Z" c={c} />{[-15, -5, 5, 15].map((x) => <Dot key={x} x={x} y={Math.abs(x) > 9 ? -14 : -18} r={2.600} c={d} />)}{BASE(d)}</>;
const king = (c: string, d: string) => <><Box x={-1.800} y={-22} w={3.600} h={11} c={d} r={1} /><Box x={-5.500} y={-19.500} w={11} h={3.600} c={d} r={1} /><P d="M-9 10C-18 -4 -9 -14 0 -7C9 -14 18 -4 9 10Z" c={c} />{BASE(d)}</>;
const bishop = (c: string, d: string) => <><Dot x={0} y={-18} r={2.800} c={d} /><P d="M0 -16C11 -8 9 3 5 10H-5C-9 3 -11 -8 0 -16Z" c={c} /><Line d="M2 -10L-3 -3" c={d} w={2.400} />{BASE(d)}</>;

const cup = <><Line d="M-11 -13C-21 -13 -19 0 -8 1M11 -13C21 -13 19 0 8 1" c={GOLD2} w={3.500} /><P d="M-12 -17H12C12 -3 8 4 0 4S-12 -3 -12 -17Z" c={GOLD} /><Box x={-2.500} y={3} w={5} h={8} c={GOLD2} /><Box x={-9} y={10} w={18} h={8} c={INK} /><Box x={-5} y={12.500} w={10} h={3} c={SAND} /><Star y={-8} r={5.500} c={PINK2} /></>;
const medal = <><P d="M-12 -20H-3L5 -3H-4Z" c={PINK} /><P d="M12 -20H3L-5 -3H4Z" c={PINK2} /><Dot x={0} y={7} r={12} c={GOLD} /><Dot x={0} y={7} r={8.500} c={CREAM} /><Star y={7} r={6} c={GOLD2} /></>;
const flame = (s = 1, x = 0, y = 0) => <g transform={`translate(${x} ${y}) scale(${s})`}><P d="M2 -20C3 -10 15 -6 13 6C12 15 7 19 0 19S-13 14 -13 6C-13 0 -9 -3 -7 -7C-6 -3 -4 -1 -2 -1C-4 -9 -2 -16 2 -20Z" c={RED} /><P d="M1 -4C3 2 8 3 7 10C6 15 3 17 0 17S-7 15 -7 10C-7 6 -4 4 -3 1C-2 3 -1 4 0 4C0 0 0 -2 1 -4Z" c={GOLD} /></g>;
const book = <><P d="M0 -10C-6 -16 -14 -16 -19 -13V13C-14 10 -6 10 0 15Z" c={CREAM} /><P d="M0 -10C6 -16 14 -16 19 -13V13C14 10 6 10 0 15Z" c={SAND} /><Line d="M-14 -7C-10 -8 -7 -7 -4 -5M-14 0C-10 -1 -7 0 -4 2" c={SKY2} w={2} /><P d="M7 -14H13V3L10 0L7 3Z" c={RED} /></>;
const books = <><Box x={-17} y={6} w={34} h={10} c={SKY2} /><Box x={-13} y={-4} w={30} h={10} c={PINK} /><Box x={-16} y={-14} w={28} h={10} c={MINT} />{[9, -1, -11].map((y) => <Box key={y} x={6} y={y} w={4} h={4} c={CREAM} />)}</>;
const gem = <><P d="M-19 -7L-10 -17H10L19 -7L0 18Z" c={SKY} /><P d="M-19 -7H19L0 18Z" c={SKY2} /><P d="M-8 -7L0 -17L8 -7L0 18Z" c={CREAM} /><Star x={14} y={-17} r={4} c={GOLD} /></>;
const door = <><P d="M-15 18V-4A15 15 0 0 1 15 -4V18Z" c={SAND} /><P d="M-9 18V-3A9 9 0 0 1 9 -3V18Z" c={INK} /><P d="M-9 18V-3A9 9 0 0 1 0 -12V14Z" c={GOLD} /><Dot x={-3} y={4} r={1.600} c={INK} /><Box x={-19} y={16} w={38} h={4} c={CREAM} /></>;
const tree = <><Box x={-3} y={2} w={6} h={16} c={GOLD2} /><Dot x={-9} y={-1} r={9} c={MINT2} /><Dot x={9} y={-1} r={9} c={MINT2} /><Dot x={0} y={-9} r={11} c={MINT} /><Dot x={-6} y={-5} r={2.200} c={RED} /><Dot x={7} y={-9} r={2.200} c={RED} /><Box x={-11} y={16} w={22} h={4} c={SAND} /></>;
const steps = <>{[0, 1, 2, 3].map((i) => <Box key={i} x={-18 + i * 9} y={10 - i * 8} w={9} h={8 + i * 8} c={i % 2 ? SAND : CREAM} r={0} />)}<Line d="M13 -14V-22" c={INK} w={2} /><P d="M13 -22L23 -19L13 -16Z" c={RED} /></>;
const temple = <><P d="M-20 -7L0 -20L20 -7Z" c={GOLD} /><Box x={-18} y={-7} w={36} h={4} c={GOLD2} />{[-14, -4, 6].map((x) => <Box key={x} x={x} y={-1} w={8} h={15} c={CREAM} r={0} />)}<Box x={-19} y={13} w={38} h={5} c={SAND} /><Star y={-12} r={4} /></>;
const candles = <>{[[-12, -2, SKY], [0, -9, PINK], [12, -2, MINT]].map(([x, y, c]) => <g key={x as number}><Box x={(x as number) - 4} y={y as number} w={8} h={18 - (y as number)} c={c as string} />{flame(0.32, x as number, (y as number) - 7)}</g>)}<Box x={-19} y={15} w={38} h={4} c={GOLD2} /></>;
const calendar = <><Box x={-17} y={-14} w={34} h={31} c={CREAM} r={3} /><P d="M-17 -5V-11Q-17 -14 -14 -14H14Q17 -14 17 -11V-5Z" c={RED} /><Box x={-10} y={-19} w={4} h={9} c={INK} /><Box x={6} y={-19} w={4} h={9} c={INK} />{flame(0.48, 0, 6)}</>;
const sun = <><P d={star(0, 0, 21, 12, 0.66)} c={GOLD} /><Dot x={0} y={0} r={12} c={GOLD2} />{flame(0.5, 0, 0)}</>;
const coins = <>{[[-9, 12], [-9, 6], [-9, 0], [9, 12], [9, 6]].map(([x, y]) => <g key={`${x}${y}`}><ellipse cx={x} cy={y! + 2} rx={10} ry={4.500} fill={GOLD2} /><ellipse cx={x} cy={y} rx={10} ry={4.500} fill={GOLD} /></g>)}<Dot x={7} y={-10} r={8} c={GOLD} /><Star x={7} y={-10} r={5} /></>;
const crown = <><P d="M-18 10L-21 -14L-9 -4L0 -19L9 -4L21 -14L18 10Z" c={GOLD} /><Box x={-18} y={9} w={36} h={8} c={GOLD2} />{[[-21, -15], [0, -20], [21, -15]].map(([x, y]) => <Dot key={x} x={x!} y={y!} r={3} c={PINK} />)}<Dot x={0} y={2} r={3.500} c={RED} /><Dot x={-10} y={13} r={2} c={SKY} /><Dot x={10} y={13} r={2} c={SKY} /></>;
const piecePuzzle = <><P d="M-15 -10H-5C-9 -22 9 -22 5 -10H15V0C27 -4 27 14 15 10V18H-15Z" c={MINT} /><P d="M-15 8H15V10V18H-15Z" c={MINT2} /><Star x={0} y={3} r={6} /></>;
const target = <><Dot x={-2} y={2} r={17} c={CREAM} /><Dot x={-2} y={2} r={12} c={RED} /><Dot x={-2} y={2} r={7} c={CREAM} /><Dot x={-2} y={2} r={3} c={RED2} /><Line d="M-2 2L16 -16" c={INK} w={2.600} /><P d="M13 -20L16 -16L20 -13L13 -13Z" c={GOLD} /></>;
const rosetteBadge = <><P d="M-9 6L-13 21L-7 17L-3 21L0 8ZM9 6L13 21L7 17L3 21L0 8Z" c={SKY2} /><P d={star(0, -3, 18, 14, 0.8)} c={PINK} /><Dot x={0} y={-3} r={11} c={PINK2} /><Star y={-3} r={8} c={GOLD} /></>;
const bolt = <><P d="M4 -21L-13 4H-2L-6 21L14 -6H2L9 -21Z" c={GOLD} /><P d="M4 -21L-13 4H-2L2 -6L9 -21Z" c={CREAM} /></>;
const mountain = <><Dot x={11} y={-12} r={7} c={GOLD} /><P d="M-21 17L-5 -12L11 17Z" c={MINT} /><P d="M-2 17L10 -3L22 17Z" c={MINT2} /><P d="M-5 -12L-11 -1L-7 -3L-4 0L-1 -4L1 -1Z" c={CREAM} /></>;
const storm = <><Dot x={-9} y={-6} r={9} c={SKY} /><Dot x={2} y={-11} r={11} c={SKY} /><Dot x={11} y={-4} r={8} c={SKY} /><Box x={-17} y={-6} w={35} h={9} c={SKY} r={4} /><P d="M1 -1L-8 11H-2L-4 21L9 7H2L6 -1Z" c={GOLD} /></>;
const hourglass = <><P d="M-11 -16H11C11 -6 3 -3 3 0C3 3 11 6 11 16H-11C-11 6 -3 3 -3 0C-3 -3 -11 -6 -11 -16Z" c={CREAM} /><P d="M-7 -10H7L0 -2ZM-9 16C-7 9 7 9 9 16Z" c={GOLD} /><Box x={-15} y={-20} w={30} h={5} c={GOLD2} /><Box x={-15} y={15} w={30} h={5} c={GOLD2} /></>;
const compass = <><Dot x={0} y={0} r={19} c={GOLD} /><Dot x={0} y={0} r={15} c={CREAM} /><g transform="rotate(38)"><P d="M0 -13L5 0H-5Z" c={RED} /><P d="M0 13L5 0H-5Z" c={SKY2} /></g><Dot x={0} y={0} r={2.400} c={INK} /></>;
const flag = <><Box x={-14} y={-20} w={3.500} h={39} c={CREAM} /><P d="M-10 -19C-2 -23 6 -13 17 -18V3C6 8 -2 -2 -10 2Z" c={RED} /><Star x={2} y={-8} r={6} c={GOLD} /><Box x={-20} y={16} w={16} h={4} c={SAND} /></>;
const shield = (mark: ReactNode) => <><P d="M0 -20C7 -16 12 -15 17 -15C18 4 11 14 0 20C-11 14 -18 4 -17 -15C-12 -15 -7 -16 0 -20Z" c={GOLD} /><P d="M0 -20C7 -16 12 -15 17 -15C18 4 11 14 0 20Z" c={GOLD2} />{mark}</>;
const scales = <><Box x={-1.800} y={-17} w={3.600} h={33} c={CREAM} /><Box x={-17} y={-14} w={34} h={3.500} c={CREAM} /><Line d="M-15 -12L-21 2H-9ZM15 -12L9 2H21Z" c={SAND} w={1.400} /><P d="M-22 2H-8C-9 10 -21 10 -22 2ZM8 2H22C21 10 9 10 8 2Z" c={GOLD} /><Box x={-10} y={15} w={20} h={5} c={GOLD2} /><Dot x={0} y={-17} r={3.500} c={GOLD} /></>;
const road = <><P d="M-20 19L-5 -16H5L20 19Z" c={INK} /><Line d="M0 -11V-7M0 0V5M0 12V17" c={CREAM} w={2.400} /><Dot x={13} y={-13} r={6.500} c={GOLD} /><P d="M-21 -8L-15 -15L-9 -8Z" c={MINT} /></>;
const globe = <><Dot x={0} y={0} r={19} c={SKY} /><P d="M-14 -11C-6 -15 0 -10 -3 -6C-5 -1 -10 -2 -12 2C-17 1 -19 -4 -14 -11ZM3 0C10 -4 17 2 15 8C11 14 6 17 4 14C6 8 1 5 3 0Z" c={MINT2} /><Line d="M-24 6C-10 18 16 4 23 -9" c={GOLD} w={2.600} /><Dot x={23} y={-9} r={3.500} c={CREAM} /></>;
const lens = <><Line d="M6 6L17 18" c={GOLD2} w={6.500} /><Dot x={-4} y={-4} r={15} c={GOLD} /><Dot x={-4} y={-4} r={11} c={CREAM} /><g transform="translate(-4 -3) scale(.48)">{knight(INK, INK)}</g></>;
const passport = <><Box x={-14} y={-19} w={28} h={38} c={RED} r={3.500} /><Box x={-14} y={-19} w={5} h={38} c={RED2} r={2} /><Dot x={3} y={-4} r={7.500} c={GOLD} /><g transform="translate(3 -3) scale(.3)">{knight(INK, INK)}</g><Box x={-4} y={8} w={14} h={3} c={GOLD} /></>;
const moon = <><P d="M6 -19A19 19 0 1 0 19 8A15 15 0 0 1 6 -19Z" c={GOLD} /><Star x={10} y={-8} r={5} /><Star x={18} y={-18} r={3} /><Dot x={-8} y={3} r={3} c={GOLD2} /><Dot x={-1} y={11} r={2} c={GOLD2} /></>;
const bubbles = <><Box x={-21} y={-18} w={28} h={22} c={SKY} r={7} /><P d="M-15 3V10L-7 3Z" c={SKY} /><Box x={-7} y={-5} w={28} h={21} c={PINK} r={7} /><P d="M15 15V21L7 15Z" c={PINK} /><text x="-10" y="-2" textAnchor="middle" fontSize="15" fontWeight="800" fill={INK}>A</text><text x="7" y="12" textAnchor="middle" fontSize="15" fontWeight="800" fill={INK}>अ</text></>;
const g = (x: number, s: number, body: ReactNode, y = 0) => <g transform={`translate(${x} ${y}) scale(${s})`}>{body}</g>;

export type Plate = 'blue' | 'orange' | 'green' | 'red' | 'violet' | 'night' | 'teal';
export interface Scene { value: string; plate: Plate; art: ReactNode }
const s = (value: string, plate: Plate, art: ReactNode): Scene => ({ value, plate, art });

export const SCENES: Record<string, Scene> = {
  // Learning
  'first-lesson': s('1', 'blue', book),
  'perfect-lesson': s('100%', 'night', gem),
  'lessons-3': s('3', 'orange', books),
  'unit-done': s('Unit', 'teal', door),
  'lessons-10': s('10', 'red', tree),
  'lessons-50': s('50', 'violet', steps),
  'lessons-130': s('130', 'green', temple),
  // Keeping at it
  'streak-3': s('3 days', 'night', flame()),
  'streak-7': s('7 days', 'violet', candles),
  'streak-30': s('30 days', 'blue', calendar),
  'streak-100': s('100 days', 'teal', sun),
  'xp-100': s('100 XP', 'red', g(0, 1, knight(CREAM, GOLD))),
  'xp-500': s('500 XP', 'night', coins),
  'xp-2500': s('2500 XP', 'violet', crown),
  // Training
  'first-puzzle': s('1', 'blue', piecePuzzle),
  'puzzles-50': s('50', 'teal', target),
  'puzzles-500': s('500', 'night', rosetteBadge),
  'run-10': s('10 in a row', 'red', bolt),
  'puzzle-1500': s('1500', 'blue', mountain),
  'storm-20': s('20', 'night', storm),
  'reviews-50': s('50', 'green', hourglass),
  'openings-5': s('5 lines', 'orange', compass),
  'endgames-5': s('5 won', 'teal', flag),
  // Playing
  'first-game': s('1', 'red', <>{g(-9, 0.85, pawn(CREAM, SAND))}{g(10, 0.85, pawn(INK, '#11152B'))}</>),
  'first-win': s('1st win', 'night', cup),
  'beat-1400': s('1400', 'green', g(0, 1, rook(GOLD, GOLD2))),
  'win-20': s('Under 20', 'violet', <><Line d="M-22 -9H-12M-24 1H-14M-22 11H-12" c={CREAM} w={2.600} />{g(5, 0.95, knight(GOLD, GOLD2))}</>),
  'pawn-queen': s('Promoted', 'red', <>{g(2, 0.95, queen(GOLD, GOLD2))}{g(-18, 0.42, pawn(CREAM, SAND), 9)}</>),
  'draw': s('Draw', 'blue', scales),
  'long-road': s('60 moves', 'orange', road),
  'first-rated': s('Online', 'night', globe),
  'first-review': s('1', 'teal', lens),
  // The end of a lesson, test or set (shown on the finish pages, not kept in the album)
  'end-lesson': s('Lesson', 'red', medal),
  'end-test': s('Test', 'violet', shield(<Line d="M-8 0L-2 6L9 -6" c={CREAM} w={5} />)),
  'end-puzzle': s('Puzzles', 'teal', piecePuzzle),
  'end-opening': s('Opening', 'green', compass),
  // Where the placement test puts you
  'stage-knight': s('Knight', 'teal', g(0, 1, knight(CREAM, GOLD))),
  'stage-bishop': s('Bishop', 'violet', g(0, 1, bishop(CREAM, GOLD))),
  'stage-rook': s('Rook', 'blue', g(0, 1, rook(CREAM, GOLD))),
  'stage-queen': s('Queen', 'red', g(0, 1, queen(GOLD, GOLD2))),
  'stage-king': s('King', 'night', g(0, 1, king(GOLD, GOLD2))),
  'stage-master': s('Master', 'green', crown),
  // Making it yours
  'rating-imported': s('Passport', 'blue', passport),
  'dark-mode': s('Night', 'night', moon),
  'hindi': s('Two languages', 'orange', bubbles),
};
