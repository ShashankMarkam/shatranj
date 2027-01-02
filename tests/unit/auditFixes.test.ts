import { describe, expect, it } from 'vitest';
import { parseGame } from '../../src/games/importer';
import { mergeMarks } from '../../src/openings/gone';
import { EMPTY, merge } from '../../src/sync/merge';
import type { Card } from '../../src/openings/srs';

describe('audit fixes', () => {
  it('gives a game with no date an empty date, not question marks', () => {
    expect(parseGame('1. e4 e5 2. Bc4 Nc6 3. Qh5 Nf6 4. Qxf7# 1-0')!.date).toBe('');
  });

  it('keeps a removed opening line removed after syncing with a device that still has it', () => {
    const card = { id: 'line-1', famId: 'f', reps: 2 } as Card;
    const here = { ...EMPTY, openingMarks: { 'line-1': { at: '2027-01-02T10:00:00Z', gone: true } } };
    const there = { ...EMPTY, openingCards: [card] };
    expect(merge(here, there).openingCards).toEqual([]);
    expect(merge(there, here).openingCards).toEqual([]);
  });

  it('lets a later add win over an earlier removal', () => {
    const gone = { x: { at: '2027-01-01', gone: true } };
    const back = { x: { at: '2027-01-02', gone: false } };
    expect(mergeMarks(gone, back).x.gone).toBe(false);
    expect(mergeMarks(back, gone).x.gone).toBe(false);
  });
});
