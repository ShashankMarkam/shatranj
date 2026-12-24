import type { ReactNode } from 'react';
import type { FLAIRS } from './flairs';

/* Flairs: our own game stickers. Flat bright colour, a thick navy outline, a shade below and a shine above; the navy drop shadow is in CSS. */
const N = '#17154B';
const S = { stroke: N, strokeWidth: 2.6, strokeLinejoin: 'round', strokeLinecap: 'round' } as const;
const P = ({ d, f, w }: { d: string; f: string; w?: number }) => <path d={d} fill={f} {...S} {...(w ? { strokeWidth: w } : {})} />;
/** a shade or a shine: colour with no outline */
const F = ({ d, f, o = 1 }: { d: string; f: string; o?: number }) => <path d={d} fill={f} opacity={o} />;
const G = ({ d, w = 2.4, o = 0.75 }: { d: string; w?: number; o?: number }) => <path d={d} fill="none" stroke="#fff" strokeWidth={w} strokeLinecap="round" opacity={o} />;
const K = ({ d, w = 2 }: { d: string; w?: number }) => <path d={d} fill="none" stroke={N} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />;
/** the two tall dot eyes that bring a sticker to life */
const Eyes = ({ x = 24, y = 24, dx = 7, f = N }: { x?: number; y?: number; dx?: number; f?: string }) => <>{(dx ? [x - dx, x + dx] : [x]).map((c) => <ellipse key={c} cx={c} cy={y} rx="2.3" ry="3.4" fill={f} />)}</>;
const Blush = ({ x = 24, y = 30, dx = 11 }: { x?: number; y?: number; dx?: number }) => <>{(dx ? [x - dx, x + dx] : [x]).map((c) => <ellipse key={c} cx={c} cy={y} rx="3.4" ry="2" fill="#FF6B8B" opacity=".55" />)}</>;
const C = ({ x, y, r, f, w }: { x: number; y: number; r: number; f: string; w?: number }) => <circle cx={x} cy={y} r={r} fill={f} {...S} {...(w ? { strokeWidth: w } : {})} />;

const ART: Record<(typeof FLAIRS)[number], ReactNode> = {
  crown: <><P d="M8 39L4 13l11 9 9-17 9 17 11-9-4 26q-16 6-32 0z" f="#FFC727" /><F d="M9 33q15 5 30 0l-1 5q-14 5-28 0z" f="#F08A1D" /><G d="M10 21l2 9" /><C x={24} y={28} r={4} f="#FF4D6D" w={2} /><C x={24} y={6} r={3} f="#FFE066" w={2} /></>,
  horse: <><P d="M13 44c0-12 8-14 10-19l-12 4-6-6c4-8 10-14 17-16l3-5 4 5c11 3 16 13 14 24-1 6-2 9-1 13z" f="#4DA8FF" /><F d="M37 12c7 7 8 17 5 25l-6 1c3-10 3-18 1-26z" f="#8B46D9" /><G d="M13 19q4-5 9-7" /><Eyes x={24} y={20} dx={0} /><ellipse cx="10" cy="23" rx="1.6" ry="2.4" fill={N} /></>,
  pawnstar: <><P d="M9 43q0-6 6-7l4-13h10l4 13q6 1 6 7z" f="#FFC727" /><C x={24} y={16} r={10} f="#FFD84D" /><Eyes y={16} dx={4} /><G d="M18 11q2-3 5-3" /><P d="M38 27l3 6 6 1-4 5 1 6-6-3-5 3 1-6-4-5 6-1z" f="#FF4D6D" w={2} /></>,
  board: <><P d="M5 9q0-4 4-4h30q4 0 4 4v30q0 4-4 4H9q-4 0-4-4z" f="#3FC9A2" /><F d="M11 11h9v9h-9zM28 11h9v9h-9zM20 20h8v8h-8zM11 28h9v9h-9zM28 28h9v9h-9z" f="#E8FFF6" /><K d="M11 11h26v26H11z" /><G d="M9 14v-4q0-2 3-2h5" /></>,
  shield: <><P d="M24 4l18 6v13q-1 15-18 22Q7 38 6 23V10z" f="#3D7BFF" /><F d="M24 4l18 6v13q-1 15-18 22z" f="#2B55C9" /><K d="M24 4l18 6v13q-1 15-18 22Q7 38 6 23V10z" w={2.6} /><P d="M24 13l4 7 8 2-6 6 1 8-7-4-7 4 1-8-6-6 8-2z" f="#FFD84D" w={2} /><G d="M11 14v9" /></>,
  swords: <><P d="M6 6l9 2 20 21-6 6L8 14z" f="#D7ECFF" /><P d="M42 6l-9 2-20 21 6 6 21-21z" f="#9CD2FF" /><P d="M25 33l10-10 3 3-10 10zM23 33L13 23l-3 3 10 10z" f="#FFC727" w={2.2} /><P d="M32 33l8 8-4 4-8-8zM16 33l-8 8 4 4 8-8z" f="#E0455E" w={2.2} /><G d="M10 9l12 12" w={1.8} /></>,
  bolt: <><P d="M28 3L7 27h13l-5 18 26-27H28l6-15z" f="#FFD21F" /><F d="M28 18h13L15 45l9-22z" f="#FF9A1F" /><K d="M28 3L7 27h13l-5 18 26-27H28l6-15z" w={2.6} /><G d="M25 9L13 23" /></>,
  fire: <><P d="M26 3c1 10 16 14 16 27 0 10-8 15-18 15S6 40 6 30c0-6 4-10 7-14 0 4 2 7 5 7-2-9 1-16 8-20z" f="#FF4D3D" /><F d="M24 21c3 7 12 9 12 16 0 5-5 8-12 8s-12-3-12-8c0-4 3-6 5-9 1 3 2 4 4 4-1-5 0-8 3-11z" f="#FFB31F" /><Eyes y={34} dx={5} /><G d="M11 27q0-4 3-7" /></>,
  target: <><C x={23} y={26} r={19} f="#FF4D6D" /><C x={23} y={26} r={12} f="#FFF3E0" w={2} /><C x={23} y={26} r={5} f="#FF4D6D" w={2} /><K d="M23 26L40 9" w={3.4} /><P d="M37 6l2 6 6 2-5 4-6-1-1-6z" f="#FFD21F" w={2} /><G d="M9 21q2-6 8-9" /></>,
  brain: <><P d="M23 8c-5-6-14-3-14 4-6 1-8 9-4 13-3 6 1 13 7 13 2 7 10 7 11 3zM25 8c5-6 14-3 14 4 6 1 8 9 4 13 3 6-1 13-7 13-2 7-10 7-11 3z" f="#FF5CA8" /><K d="M10 20q7-1 8 5M14 32q3-5 9-3M38 20q-7-1-8 5M34 32q-3-5-9-3" w={2} /><G d="M12 13q2-4 7-4" /></>,
  heart: <><P d="M24 43C6 31 3 22 5 14 8 4 20 4 24 13c4-9 16-9 19 1 2 8-1 17-19 29z" f="#FF3B5C" /><F d="M43 14c2 8-1 17-19 29-4-3-8-6-11-9 14 3 25-6 30-20z" f="#C21E4E" /><Eyes y={23} dx={7} /><Blush y={29} /><G d="M10 17q0-6 6-7" w={3} /></>,
  star: <><P d="M24 3l6 13 14 2-10 10 3 15-13-7-13 7 3-15L4 18l14-2z" f="#FFD21F" /><F d="M24 36l13 7-3-15 10-10c-4 12-12 18-20 18z" f="#FF9A1F" /><Eyes y={23} dx={5} /><G d="M19 15l3-6" /></>,
  diya: <><P d="M24 3c7 8 8 15 0 21-8-6-7-13 0-21z" f="#FFB31F" w={2.4} /><F d="M24 11c3 4 3 8 0 11-3-3-3-7 0-11z" f="#FFF27A" /><P d="M4 27h40q-3 17-20 17T4 27z" f="#FF6B35" /><F d="M42 30q-4 13-18 14-9 0-14-5 20 3 32-9z" f="#C93A2A" /><Eyes y={33} dx={7} /><G d="M9 31q1 4 4 6" /></>,
  lotus: <><P d="M24 42C10 42 3 33 3 22c9 1 17 8 21 20zM24 42c14 0 21-9 21-20-9 1-17 8-21 20z" f="#C74BD0" /><P d="M24 42C14 36 9 25 13 12c8 4 12 14 11 30zM24 42c10-6 15-17 11-30-8 4-12 14-11 30z" f="#FF5CA8" /><P d="M24 4c9 9 11 22 0 38-11-16-9-29 0-38z" f="#FF8FC7" /><G d="M20 15q-2 5-1 11" /></>,
  kite: <><P d="M25 3L43 18 24 36 7 20z" f="#FF4D6D" /><F d="M25 3l18 15-18 1z" f="#FFD21F" /><F d="M25 19l18-1-19 18z" f="#3D7BFF" /><K d="M25 3L43 18 24 36 7 20z M25 3l-1 33 M7 20l36-2" /><K d="M24 36c-2 5 5 4 3 9" w={2.4} /><P d="M27 40l7-2-2 7z" f="#3FC9A2" w={1.8} /></>,
  chai: <><K d="M17 4c-4 4 3 5 0 9M27 4c-4 4 3 5 0 9" w={2.4} /><P d="M35 22h3a8 8 0 0 1 0 16h-5" f="#3FC9C9" /><P d="M8 18h28l-3 22q-1 4-5 4H16q-4 0-5-4z" f="#4DE0D8" /><F d="M9.500 19h25l-1 6q-12 5-23 0z" f="#C47A3D" /><Eyes x={22} y={32} dx={5} /><G d="M13 29l1 8" /></>,
  mango: <><P d="M28 10c13 0 19 12 15 23-4 11-20 14-30 8S3 24 12 17s9-7 16-7z" f="#FFC727" /><F d="M13 41C5 35 4 23 12 17c-3 12 6 22 21 23-7 4-14 4-20 1z" f="#FF6B35" /><P d="M27 10q2-9 13-7-2 10-13 7z" f="#4BC94B" w={2.2} /><Eyes x={27} y={26} dx={6} /><G d="M34 16q4 2 6 6" /></>,
  peacock: <><P d="M24 43C6 40 1 27 5 16q5-9 13-6 2-7 6-7t6 7q8-3 13 6c4 11-1 24-19 27z" f="#1FB8B0" /><C x={10} y={20} r={3.200} f="#FFD21F" w={1.600} /><C x={38} y={20} r={3.200} f="#FFD21F" w={1.600} /><C x={24} y={10} r={3.200} f="#FFD21F" w={1.600} /><P d="M15 40c0-9 4-12 5-18a5 5 0 1 1 8 0c1 6 5 9 5 18q-9 7-18 0z" f="#3D5BFF" /><Eyes y={24} dx={2.800} /><P d="M22 29h4l-2 4z" f="#FF9A1F" w={1.400} /></>,
  tiger: <><P d="M8 20L5 5l13 7q6-2 12 0l13-7-3 15q7 16-4 21-12 8-24 0C1 36 2 30 8 20z" f="#FF8A1F" /><F d="M24 27c10 0 14 6 11 11q-11 9-22 0c-3-5 1-11 11-11z" f="#FFF3E0" /><K d="M24 12v7M17 13l2 5M31 13l-2 5M5 29l7 1M43 29l-7 1" w={2.400} /><Eyes y={25} dx={8} /><P d="M21 31h6l-3 4z" f="#FF5CA8" w={1.800} /><K d="M19 37q5 4 5-2 0 6 5 2" w={1.800} /></>,
  elephant: <><P d="M14 12C3 6-1 18 3 29q5 8 13 3zM34 12c11-6 15 6 11 17q-5 8-13 3z" f="#7FA6E8" /><P d="M11 20C11 9 17 5 24 5s13 4 13 15q0 10-7 14v5c0 8-10 9-13 4l4-3q3 2 3-2v-4q-13-3-13-14z" f="#9CC0FF" /><Eyes y={20} dx={6} /><Blush y={26} dx={9} /><P d="M16 28l-4 8 8-5zM32 28l4 8-8-5z" f="#FFF3E0" w={1.800} /><G d="M16 11q3-3 7-3" /></>,
  owl: <><P d="M7 5q8 7 17 6t17-6q4 14 1 27-3 13-18 13T6 32Q3 19 7 5z" f="#8B46D9" /><C x={16} y={22} r={8} f="#FFF3E0" w={2.200} /><C x={32} y={22} r={8} f="#FFF3E0" w={2.200} /><Eyes y={22} dx={8} /><P d="M20 29h8l-4 7z" f="#FFC727" w={2} /><K d="M17 39q3 3 7 0q4 3 7 0" w={1.800} /></>,
  turtle: <><P d="M9 34v9h8v-8M28 35v8h8v-9" f="#7ED957" /><P d="M3 33q0-21 20-21t19 21q-19 8-39 0z" f="#2FA84F" /><K d="M15 17l-3 8 6 7M30 17l3 8-6 7M12 25h21" w={1.800} /><P d="M34 24c0-9 12-9 12 0 0 8-8 10-12 8z" f="#7ED957" /><Eyes x={41} y={24} dx={0} /><G d="M9 23q3-6 9-7" /></>,
  moon: <><P d="M31 4a21 21 0 1 0 14 28c-13 5-24-6-21-17 1-5 4-9 7-11z" f="#FFD84D" /><F d="M45 32a21 21 0 0 1-37 3c11 8 26 7 37-3z" f="#FF9A1F" /><Eyes x={15} y={23} dx={4} /><K d="M13 31q4 3 8 0" w={1.800} /><P d="M39 8l2 4 4 1-4 3v4l-3-3-4 1 2-4-2-4h4z" f="#FFF27A" w={1.600} /></>,
  sun: <><P d="M24 2l5 8 9-4v10l10 3-7 7 5 9-10 1-1 10-8-6-7 7-4-9-10 1 3-10-8-6 9-5-4-9h10z" f="#FF9A1F" /><C x={24} y={24} r={12.500} f="#FFD21F" /><Eyes y={22} dx={4.500} /><K d="M20 29q4 3 8 0" w={1.800} /><G d="M16 19q2-4 6-5" /></>,
};

export default function FlairArt({ id }: { id: (typeof FLAIRS)[number] }) {
  return <>{ART[id]}</>;
}
