import { describe, expect, it } from 'vitest';
import { judge, HOLD_MOVES, KEEP_MOVES } from '../../src/endgames/judge';
import { keepers, menOf, read } from '../../src/endgames/exact';
import en from '../../src/i18n/en.json';
import hi from '../../src/i18n/hi.json';
import { DRILLS } from '../../src/endgames/drills';
import { Chess } from 'chess.js';

const base = { ended: null, promoted: false, bare: false, kept: null, youCp: 500, youMoves: 3 } as const;
describe('endgame judge', () => {
  it('mate wins a mate drill and a lost position ends it', () => {
    expect(judge({ ...base, goal: 'mate', ended: 'mateByYou', youCp: null })).toEqual({ done: 'won' });
    expect(judge({ ...base, goal: 'mate', ended: 'draw', youCp: null })).toEqual({ done: 'lost', why: 'drawn' });
    expect(judge({ ...base, goal: 'mate', youCp: 100 })).toEqual({ done: 'lost', why: 'slipped' });
    expect(judge({ ...base, goal: 'mate' })).toBeNull();
  });
  it('a promotion only counts while it is still winning', () => {
    expect(judge({ ...base, goal: 'promote', promoted: true, youCp: 700 })).toEqual({ done: 'won' });
    expect(judge({ ...base, goal: 'promote', promoted: true, youCp: 300 })).toBeNull();
    expect(judge({ ...base, goal: 'promote', promoted: false, youCp: 700 })).toBeNull();
  });
  it('holding a draw: any draw ends it won, so does surviving long enough, being worse than lost ends it', () => {
    expect(judge({ ...base, goal: 'draw', ended: 'draw', youCp: null })).toEqual({ done: 'won' });
    expect(judge({ ...base, goal: 'draw', youCp: 0, youMoves: HOLD_MOVES })).toEqual({ done: 'won' });
    expect(judge({ ...base, goal: 'draw', youCp: -1200 })).toEqual({ done: 'lost', why: 'slipped' });
    expect(judge({ ...base, goal: 'draw', youCp: -400 })).toBeNull(); // a dead draw the engine dislikes
    expect(judge({ ...base, goal: 'draw', youCp: -20 })).toBeNull();
    expect(judge({ ...base, goal: 'draw', ended: 'mateAgainst', youCp: null })).toEqual({ done: 'lost', why: 'checkmated' });
  });
  it('the exact answer beats the engine, both ways', () => {
    expect(judge({ ...base, goal: 'draw', kept: true, youCp: -2000 })).toBeNull();
    expect(judge({ ...base, goal: 'promote', kept: false, youCp: 900 })).toEqual({ done: 'lost', why: 'slipped' });
    expect(judge({ ...base, goal: 'promote', kept: true, promoted: true, youCp: null })).toEqual({ done: 'won' });
    expect(judge({ ...base, goal: 'mate', kept: true, promoted: true, youCp: null })).toBeNull(); // still has to mate
  });
  it('winning means the last enemy piece is gone, and staying winning means lasting long enough', () => {
    expect(judge({ ...base, goal: 'win', bare: true })).toEqual({ done: 'won' });
    expect(judge({ ...base, goal: 'promote', bare: true })).toBeNull();
    expect(judge({ ...base, goal: 'keep', youMoves: KEEP_MOVES })).toEqual({ done: 'won' });
    expect(judge({ ...base, goal: 'keep', youMoves: KEEP_MOVES, youCp: 100 })).toEqual({ done: 'lost', why: 'slipped' });
    expect(judge({ ...base, goal: 'keep', youMoves: KEEP_MOVES, youCp: null })).toBeNull(); // not before the engine has looked
  });
  it('reads the tablebase from the side that moves', () => {
    const k = read({ category: 'win', dtm: 21, moves: [{ uci: 'e6d6', san: 'Kd6', category: 'loss' }, { uci: 'e5e6', san: 'e6', category: 'draw' }, { uci: 'e6f5', san: 'Kf5', category: 'cursed-win' }] })!;
    expect([k.worth, k.mateIn, ...k.moves.map((m) => m.worth)]).toEqual([1, 11, 1, 0, 0]);
    expect(keepers(k, 'promote').map((m) => m.san)).toEqual(['Kd6']);
    expect(keepers(k, 'draw')).toHaveLength(3);
    expect(read({ category: 'unknown', moves: [] })).toBeNull();
    expect(read({ category: 'win', moves: [{ uci: 'e6d6', san: 'Kd6', category: 'unknown' }] })).toBeNull();
    expect(menOf('4k3/8/4K3/4P3/8/8/8/8 w - - 0 1')).toBe(3);
  });
  it('every drill is a legal position that is not already over, with its own words in both languages', () => {
    for (const d of DRILLS) {
      const c = new Chess(d.fen);
      expect(c.isGameOver(), d.id).toBe(false);
      for (const text of [en, hi] as unknown as Record<string, string>[]) for (const k of ['title', 'idea']) expect(text[`endgame.${d.id}.${k}`], `${d.id}.${k}`).toBeTruthy();
    }
    expect(new Set(DRILLS.map((d) => d.id)).size).toBe(DRILLS.length);
  });
});
