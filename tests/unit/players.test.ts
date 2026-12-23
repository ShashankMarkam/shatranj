import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import greats from '../../src/content/greats/games.json';
import data from '../../src/library/players.json';
import { flagOf, photoOf, shortName } from '../../src/library/players';

const LIB = 'public/library/people-v1';
const people = Object.entries(data.people as Record<string, { f: string; p?: string }>);
const credits = JSON.parse(readFileSync(`${LIB}/faces/credits.json`, 'utf8')) as string[][];

describe('player photos and flags', () => {
  it('has every file it points to, and no others', () => {
    for (const [, p] of people) for (const part of p.f.split(',')) expect(existsSync(`${LIB}/flags/${part.split('<')[0]}.webp`)).toBe(true);
    const used = people.flatMap(([, p]) => (p.p ? [`${p.p}.webp`] : []));
    expect(new Set(readdirSync(`${LIB}/faces`).filter((f) => f.endsWith('.webp')))).toEqual(new Set(used));
  });
  it('credits every photo, with a free licence and its page', () => {
    expect(credits.map((c) => c[0]).sort()).toEqual(people.filter(([, p]) => p.p).map(([n]) => n).sort());
    for (const [, by, licence, url, page] of credits) {
      expect(licence).toMatch(/^(CC0|CC BY(-SA)? [\d.]+( [a-z]+)?|Public domain)$/);
      expect(page).toMatch(/^https:\/\/commons\.wikimedia\.org\//);
      if (licence.startsWith('CC BY')) { expect(by).not.toBe(''); expect(url).toMatch(/^https:/); }
    }
  });
  it('shows the flag of the year', () => {
    expect([1980, 1995, undefined].map((y) => flagOf('Anatoly Karpov', y))).toEqual(['su', 'ru', 'ru']);
    expect([1950, 1958].map((y) => flagOf('Mikhail Tal', y))).toEqual(['su', 'su']);
    expect([2014, 2018].map((y) => flagOf('Fabiano Caruana', y))).toEqual(['it', 'us']);
    expect(flagOf('Nobody Known')).toBeUndefined();
  });
  it('knows everyone in the 49 famous games but the opera pair and one little-known opponent', () => {
    const names = new Set((Object.values(greats) as { white: string; black: string }[]).flatMap((g) => [g.white, g.black]));
    expect([...names].filter((n) => !flagOf(n, 1950))).toEqual(['Duke of Brunswick and Count Isouard', 'Glucksberg']);
    expect(photoOf('Liren Ding')).toBe(photoOf('Ding Liren'));
    expect(shortName('Liren Ding')).toBe('Ding');
  });
});
