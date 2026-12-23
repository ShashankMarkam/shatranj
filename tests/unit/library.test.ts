import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { Chess } from 'chess.js';
import { pack, unpack } from '../../src/library/codec';
import { has, parseShelf, playersOf, type Shelf } from '../../src/library/library';
import { guessPlies, guessPoints, ideaChoices, slips } from '../../src/library/guess';
import { IDEAS } from '../../src/content/greats';
import { playUci } from '../../src/chess/moves';

const DIR = 'public/library/v1/';
const index = JSON.parse(readFileSync(`${DIR}index.json`, 'utf8')) as { shelves: Shelf[] };

describe('the game library', () => {
  it('packs every kind of move and gives it back', () => {
    const moves = ['e2e4', 'h7h8q', 'a2a1n', 'a1h8', 'h1a8'];
    expect(unpack(pack(moves))).toEqual(moves);
  });
  it('has the file and the number of games its index promises', () => {
    expect(readdirSync(DIR).length).toBe(index.shelves.length + 1);
    for (const s of index.shelves) expect(readFileSync(`${DIR}${s.id}.txt`, 'utf8').split('\n').length, s.id).toBe(s.n);
  });
  it('plays through from start to finish (one game from every shelf; the build checks them all)', () => {
    for (const s of index.shelves) {
      const g = parseShelf(s.id, readFileSync(`${DIR}${s.id}.txt`, 'utf8'))[Math.floor(s.n / 2)];
      const c = new Chess();
      for (const u of g.moves) expect(playUci(c, u), `${g.id} ${u}`).not.toBeNull();
      expect(s.players[g.white]).toBeGreaterThan(0);
    }
  });
  it('finds a player without the accents', () => {
    expect(playersOf(index.shelves, 'jose capablanca')[0].name).toBe('José Raúl Capablanca');
    expect(playersOf(index.shelves, 'polgar')[0].name).toBe('Judit Polgár');
    expect(playersOf(index.shelves, 'ding').map((p) => p.name)).toEqual(['Ding Liren']);
    expect(has('Zurich 1953', '1953 zur')).toBe(true);
  });
});

describe('guess the move', () => {
  it('asks for one side’s real decisions, at most ten', () => {
    const g = parseShelf('wc1972', readFileSync(`${DIR}wc1972.txt`, 'utf8')).find((x) => x.round === '6')!;
    const plies = guessPlies(g.moves, 'w', [41, 51]);
    expect(plies.length).toBe(10);
    expect(plies).toEqual(expect.arrayContaining([40, 50]));
    expect(plies.every((p) => p % 2 === 0)).toBe(true);
  });
  it('pays for the same move, a move as good, and nothing for a blunder', () => {
    expect(guessPoints(true, 'w', 0, -900)).toBe(3);
    expect(guessPoints(false, 'w', 120, 110)).toBe(2);
    expect(guessPoints(false, 'b', -120, 300)).toBe(0);
  });
  it('offers three different ideas with the right one among them', () => {
    for (const idea of IDEAS) for (let p = 0; p < 60; p++) { const c = ideaChoices(idea, p); expect(new Set(c).size).toBe(3); expect(c).toContain(idea); }
  });
  it('marks the moves that threw a lot away, for the side that made them', () => {
    expect(slips([0, 20, 300, 280, -500])).toEqual([{ ply: 2, grade: 'blunder' }]);
  });
});
