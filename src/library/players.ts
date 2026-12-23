import data from './players.json';

interface Person { /** Flags by year, "su<1992,ru": the Soviet flag before 1992, then the Russian one. */ f: string; /** What a crowd would shout, when it is not the last word. */ s?: string; /** Photo file. */ p?: string }
const PEOPLE = data.people as Record<string, Person>;
const ALIAS = data.alias as Record<string, string>;

/** The name the world knows a player by, from the way a game file writes it. */
export const nameOf = (raw: string): string => ALIAS[raw] ?? raw;
export const shortName = (raw: string): string => PEOPLE[nameOf(raw)]?.s ?? nameOf(raw).split(' ').at(-1)!;
export const photoOf = (raw: string): string | undefined => PEOPLE[nameOf(raw)]?.p;
/** The flag a player sat under in a year; the last one when no year is given. */
export function flagOf(raw: string, year = 9999): string | undefined {
  for (const part of PEOPLE[nameOf(raw)]?.f.split(',') ?? []) {
    const [code, until] = part.split('<');
    if (!until || year < Number(until)) return code;
  }
  return undefined;
}
