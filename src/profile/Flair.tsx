import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { FLAIRS } from './flairs';

/* Flairs: tiny pictures a player wears beside their name. Original drawings in a 24 x 24 box, made to read at 18px. */
const K = '#23242C';
const I = { stroke: K, strokeWidth: 1.5, strokeLinejoin: 'round', strokeLinecap: 'round' } as const;
const R = '#E2718F', O = '#F2A63B', B = '#4B80CE', G = '#4E9B63', T = '#C4603F', C = '#FFF6E3', V = '#8C6BC1', S = '#BCD3F0';

const ART: Record<(typeof FLAIRS)[number], ReactNode> = {
  // on the board
  crown: <><path d="M3 19 L2 7 L8 11.500 L12 4 L16 11.500 L22 7 L21 19 Z" fill={O} {...I} /><circle cx="12" cy="15" r="1.700" fill={R} /></>,
  horse: <path d="M6 21 H18 Q19 9 11.500 4 L11 2 L9 4.500 Q5 8 3.500 13 L6 15.500 L9.500 13 Q11 13 11.500 11.500 Q11 16 6 21 Z" fill={C} {...I} />,
  pawnstar: <><path d="M5 21 H19 Q14 17 14 12 H10 Q10 17 5 21 Z" fill={S} {...I} /><circle cx="12" cy="7.500" r="4.500" fill={O} {...I} /></>,
  board: <><path d="M3 3 H21 V21 H3 Z" fill={C} {...I} /><path d="M3 3 H12 V12 H3 Z M12 12 H21 V21 H12 Z" fill={B} /><path d="M3 3 H21 V21 H3 Z" fill="none" {...I} /></>,
  shield: <><path d="M12 2 L20.500 5 V11 Q20.500 18 12 22 Q3.500 18 3.500 11 V5 Z" fill={B} {...I} /><path d="M12 2 V22 M3.500 10.500 H20.500" stroke={C} strokeWidth="2" /><path d="M12 2 L20.500 5 V11 Q20.500 18 12 22 Q3.500 18 3.500 11 V5 Z" fill="none" {...I} /></>,
  swords: <><path d="M4 3 L16 15 M20 3 L8 15" stroke={K} strokeWidth="5" strokeLinecap="round" /><path d="M4 3 L16 15 M20 3 L8 15" stroke={S} strokeWidth="2.400" strokeLinecap="round" /><path d="M13.500 18.500 L19.500 12.500 M10.500 18.500 L4.500 12.500" stroke={O} strokeWidth="2.600" strokeLinecap="round" /><path d="M17 16 L21 20.500 M7 16 L3 20.500" {...I} strokeWidth="2.600" /></>,
  // moods
  bolt: <path d="M14 2 L4 13.500 H11 L9 22 L20 9.500 H12.500 Z" fill={O} {...I} />,
  fire: <><path d="M12 2 Q20 9 19 15 Q18 22 12 22 Q6 22 5 15.500 Q5 12 8 9 Q9 12 10.500 12 Q12.500 8 12 2 Z" fill={T} {...I} /><path d="M12 13 Q15.500 16 14.500 18.500 Q13.500 20.500 12 20.500 Q10 20.500 9.500 18.300 Q9.500 16 12 13 Z" fill={O} /></>,
  target: <><circle cx="12" cy="12" r="10" fill={C} {...I} /><circle cx="12" cy="12" r="6.200" fill={R} {...I} strokeWidth="1.200" /><circle cx="12" cy="12" r="2.300" fill={C} /></>,
  brain: <><path d="M12 4 Q9 1.500 7 4 Q3.500 4.500 4 8 Q1.500 11 4 14 Q3.500 18.500 7.500 19 Q9.500 22 12 20 Q14.500 22 16.500 19 Q20.500 18.500 20 14 Q22.500 11 20 8 Q20.500 4.500 17 4 Q15 1.500 12 4 Z" fill={R} {...I} /><path d="M12 4 V20 M7.500 9 Q10 9 9.500 12 M16.500 9 Q14 9 14.500 12 M7.500 15.500 H9 M16.500 15.500 H15" fill="none" {...I} strokeWidth="1.200" /></>,
  heart: <path d="M12 21 Q2 14 2.500 8 Q3.500 3 8 3.500 Q11 4 12 7 Q13 4 16 3.500 Q20.500 3 21.500 8 Q22 14 12 21 Z" fill={R} {...I} />,
  star: <path d="M12 2 L15 8.700 L22 9.500 L16.800 14.300 L18.300 21.500 L12 17.800 L5.700 21.500 L7.200 14.300 L2 9.500 L9 8.700 Z" fill={O} {...I} />,
  // India
  diya: <><path d="M12 2 Q16.500 7.500 14.500 10.500 Q12 13 9.500 10.500 Q7.500 7.500 12 2 Z" fill={O} {...I} /><path d="M2 13 H22 Q20 20.500 12 20.500 Q4 20.500 2 13 Z" fill={T} {...I} /><path d="M6 16.500 H18" stroke={O} strokeWidth="1.600" strokeDasharray="1.500 2.500" strokeLinecap="round" /></>,
  lotus: <g {...I}><path d="M12 20 Q3 20 2 11 Q8 11 12 20 Q16 11 22 11 Q21 20 12 20 Z" fill={R} /><path d="M12 20 Q5.500 14 7 6.500 Q11 9 12 20 Q13 9 17 6.500 Q18.500 14 12 20 Z" fill="#F6C3D1" /><path d="M12 20 Q8 12 12 4 Q16 12 12 20 Z" fill={C} /></g>,
  kite: <><path d="M13 2 L21 9.500 L11 17 L5 7.500 Z" fill={B} {...I} /><path d="M13 2 L11 17 M5 7.500 L21 9.500" {...I} strokeWidth="1.100" /><path d="M11 17 Q7 17.500 8 20 T3 22" fill="none" {...I} /></>,
  chai: <><path d="M8 2 q2 1.700 0 3.500 M13 2 q2 1.700 0 3.500" fill="none" {...I} /><path d="M4 8 H17 L15.500 21 H5.500 Z" fill={C} {...I} /><path d="M4.500 11.500 H16.600 L15.500 21 H5.500 Z" fill={T} {...I} /><path d="M17 10.500 Q21.500 10.500 21 14 Q20.500 17 16 17" fill="none" {...I} /></>,
  mango: <><path d="M13 5 Q21 6 21 13.500 Q20.500 21.500 12 21.500 Q3.500 21 4 14 Q5 7 13 5 Z" fill={O} {...I} /><path d="M13 5 Q15 1.500 20 2.500 Q18.500 6.500 13 5 Z" fill={G} {...I} /><path d="M8 12 Q8.500 9.500 11 8.800" fill="none" stroke={C} strokeWidth="1.800" strokeLinecap="round" /></>,
  peacock: <><path d="M12 21 Q1 17 3 7 Q7 2 12 6 Q17 2 21 7 Q23 17 12 21 Z" fill={G} {...I} /><g fill={O} stroke={K} strokeWidth="1"><circle cx="7" cy="9" r="2" /><circle cx="17" cy="9" r="2" /><circle cx="6.800" cy="14.500" r="1.700" /><circle cx="17.200" cy="14.500" r="1.700" /></g><path d="M9.500 21.500 Q9 15 11 13 Q9.500 9.500 12 8.500 Q14.500 9.500 13 13 Q15 15 14.500 21.500 Z" fill={B} {...I} /></>,
  // animals and sky
  tiger: <><path d="M4 8 L3 2.500 L8.500 4.500 Q12 3.500 15.500 4.500 L21 2.500 L20 8 Q22 16 12 21.500 Q2 16 4 8 Z" fill={C} {...I} /><path d="M12 4.500 V8 M8 5.500 L9 8 M16 5.500 L15 8 M4 12 H6.500 M20 12 H17.500" {...I} /><circle cx="8.700" cy="11.500" r="1.200" fill={B} stroke={K} /><circle cx="15.300" cy="11.500" r="1.200" fill={B} stroke={K} /><path d="M10.300 15 H13.700 L12 17 Z" fill={R} {...I} strokeWidth="1" /></>,
  elephant: <><path d="M6.500 6 Q1 4 2 10 Q3 15 7 14 M17.500 6 Q23 4 22 10 Q21 15 17 14" fill={R} {...I} /><path d="M6.500 9 Q6.500 3 12 3 Q17.500 3 17.500 9 Q17.500 14 14.500 15 Q14 21.500 18.500 20 Q17 23 13 22 Q9.500 20.500 9.500 15 Q6.500 14 6.500 9 Z" fill={S} {...I} /><circle cx="9.700" cy="9" r="1" fill={K} /><circle cx="14.300" cy="9" r="1" fill={K} /></>,
  owl: <><path d="M4 3 Q8 5 12 5 Q16 5 20 3 Q21.500 10 20 16 Q18 22 12 22 Q6 22 4 16 Q2.500 10 4 3 Z" fill={V} {...I} /><circle cx="8.300" cy="10.500" r="3.400" fill={C} {...I} /><circle cx="15.700" cy="10.500" r="3.400" fill={C} {...I} /><circle cx="8.300" cy="10.500" r="1.200" fill={K} /><circle cx="15.700" cy="10.500" r="1.200" fill={K} /><path d="M10.700 13.500 H13.300 L12 16.500 Z" fill={O} {...I} strokeWidth="1" /></>,
  turtle: <><circle cx="20" cy="12.500" r="2.600" fill={G} {...I} /><path d="M5 17 V20 H8 V17 M14 17 V20 H17 V17" fill={G} {...I} /><path d="M2 17 Q2 6 11 6 Q19 6 19 17 Z" fill={T} {...I} /><path d="M8 7 L6.500 17 M14 7 L15 17 M4 12 H18" {...I} strokeWidth="1.100" fill="none" /></>,
  moon: <><path d="M14 2 A10 10 0 1 0 22 15 A8.500 8.500 0 0 1 14 2 Z" fill={O} {...I} /><path d="M18.500 4 l.9 2 l2 .4 l-1.500 1.400 l.4 2 l-1.800 -1 l-1.800 1 l.4 -2 l-1.500 -1.400 l2 -.4 Z" fill={C} stroke={K} strokeWidth=".9" /></>,
  sun: <><g stroke={K} strokeWidth="4" strokeLinecap="round"><path d="M12 2.500 V4 M12 20 V21.500 M2.500 12 H4 M20 12 H21.500 M5.300 5.300 l1 1 M17.700 17.700 l1 1 M18.700 5.300 l-1 1 M6.300 17.700 l-1 1" /></g><g stroke={O} strokeWidth="1.800" strokeLinecap="round"><path d="M12 2.500 V4 M12 20 V21.500 M2.500 12 H4 M20 12 H21.500 M5.300 5.300 l1 1 M17.700 17.700 l1 1 M18.700 5.300 l-1 1 M6.300 17.700 l-1 1" /></g><circle cx="12" cy="12" r="5.500" fill={O} {...I} /></>,
};

/** The small picture itself, with its name for screen readers. Draws nothing for an empty or unknown flair. */
export function Flair({ id, size = 18 }: { id?: string | null; size?: number }) {
  const { t } = useTranslation();
  if (!id || !(FLAIRS as readonly string[]).includes(id)) return null;
  const name = t(`flair.${id}`);
  return <svg className="flair" viewBox="0 0 24 24" width={size} height={size} role="img" aria-label={name}><title>{name}</title>{ART[id as (typeof FLAIRS)[number]]}</svg>;
}
