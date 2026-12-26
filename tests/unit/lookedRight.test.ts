import { describe, expect, it } from 'vitest';
import i18n, { loadLanguage } from '../../src/i18n';
import { lookedRight } from '../../src/screens/reviewParts';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const say = (lng: string, missed: string, uci = 'g1f3') => lookedRight(i18n.getFixedT(lng), START, uci, missed);

describe('a wrong move in one sentence', () => {
  it('joins what looked right to what it missed', () => {
    expect(say('en', 'Their pawn can now take your pawn on e4.')).toBe('It brings a new piece into play, but their pawn can now take your pawn on e4.');
    expect(say('en', 'A check would have kept them busy.')).toBe('It brings a new piece into play, but a check would have kept them busy.');
  });
  it('leaves the capital of a move alone', () => {
    expect(say('en', 'Nf6 attacks two pieces at once.')).toContain(', but Nf6 attacks');
    expect(say('en', 'O-O-O gives check and keeps the pressure on.')).toContain(', but O-O-O gives');
  });
  it('drops the Hindi full stop in the middle', async () => {
    await loadLanguage('hi');
    expect(say('hi', 'अब Qh7# से मात है।')).toMatch(/^[^।]+, लेकिन अब Qh7# से मात है।$/);
  });
  it('says only what was missed when nothing looked right', () => {
    expect(say('en', 'Nf3 keeps your position stronger.', 'e2e5')).toBe('Nf3 keeps your position stronger.');
  });
});
