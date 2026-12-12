import { describe, expect, it } from 'vitest';
import { judge, HOLD_MOVES } from '../../src/endgames/judge';
import { DRILLS } from '../../src/endgames/drills';
import { Chess } from 'chess.js';

const base = { ended: null, promoted: false, youCp: 500, youMoves: 3 } as const;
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
    expect(judge({ ...base, goal: 'draw', youCp: -400 })).toEqual({ done: 'lost', why: 'slipped' });
    expect(judge({ ...base, goal: 'draw', youCp: -20 })).toBeNull();
    expect(judge({ ...base, goal: 'draw', ended: 'mateAgainst', youCp: null })).toEqual({ done: 'lost', why: 'checkmated' });
  });
  it('every drill is a legal position that is not already over', () => {
    for (const d of DRILLS) {
      const c = new Chess(d.fen);
      expect(c.isGameOver(), d.id).toBe(false);
    }
    expect(new Set(DRILLS.map((d) => d.id)).size).toBe(DRILLS.length);
  });
});
