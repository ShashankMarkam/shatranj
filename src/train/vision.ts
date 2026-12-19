const FILES = 'abcdefgh';

/** a1 is dark, h1 is light. */
export const isDark = (sq: string): boolean => (FILES.indexOf(sq[0]) + Number(sq[1])) % 2 === 1;

/** A random square name, never the one just asked. */
export function randomSquare(not?: string, rand: () => number = Math.random): string {
  let s: string;
  do s = FILES[Math.floor(rand() * 8)] + (1 + Math.floor(rand() * 8)); while (s === not);
  return s;
}
