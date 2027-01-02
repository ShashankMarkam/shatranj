import { describe, expect, it } from 'vitest';
import { nextFocus, skillThemes, skillsOf } from '../../src/progress/skills';
import { sanWords } from '../../src/chess/speak';

const rows = (theme: string, right: number, wrong: number) => [...Array(right).fill(true), ...Array(wrong).fill(false)].map((correct: boolean) => ({ correct, themes: [theme] }));
const of = (s: ReturnType<typeof skillsOf>, id: string) => s.find((x) => x.id === id)!;

describe('skill map', () => {
  it('scores a skill from its own puzzles, and says nothing with too few', () => {
    const s = skillsOf([...rows('fork', 3, 1), ...rows('pin', 0, 1), ...rows('mate', 4, 0), { correct: true }], []);
    expect(of(s, 'forks')).toMatchObject({ n: 5, pct: 60 });
    expect(of(s, 'mates').pct).toBeNull();
    expect(of(s, 'openings').pct).toBeNull();
  });
  it('keeps only the themes it needs', () => {
    expect(skillThemes(['fork', 'middlegame', 'crushing', 'long', 'castling'])).toEqual(['fork', 'middlegame', 'crushing', 'long']);
  });
  it('looks only at the last 30 answers', () => {
    expect(of(skillsOf([...rows('fork', 0, 40), ...rows('fork', 30, 0)], []), 'forks').pct).toBe(100);
  });
  it('points at the weakest skill, or an unmeasured one when the rest are strong', () => {
    expect(nextFocus(skillsOf([...rows('fork', 3, 3), ...rows('endgame', 1, 5)], [])).id).toBe('endgames');
    expect(nextFocus(skillsOf(rows('mate', 9, 1), [])).id).toBe('forks');
  });
});

describe('moves written as words', () => {
  const t = ((k: string, v?: Record<string, string>) => (v ? `${k}(${Object.values(v).join(',')})` : k)) as never;
  it('names the piece, the capture and castling', () => {
    expect(sanWords('Nf3', t)).toBe('Piece.n f3');
    expect(sanWords('exd5+', t)).toBe('Words.takes(piece.p,d5)+');
    expect(sanWords('Rad1', t)).toBe('Piece.r a d1');
    expect(sanWords('O-O', t)).toBe('words.castleShort');
    expect(sanWords('e8=Q#', t)).toBe('Piece.p e8=piece.q#');
  });
});
