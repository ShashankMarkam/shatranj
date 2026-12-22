import { describe, expect, it } from 'vitest';
import { inboxCount } from '../../src/live/inbox';

const who = { username: 'a', displayName: 'A', avatar: '' };
describe('the bell', () => {
  it('counts everything its list shows, and copes with a server that sends no turns', () => {
    expect(inboxCount(null)).toBe(0);
    expect(inboxCount({ incoming: [who], challenges: [] })).toBe(1);
    // races are part of turns, not extra
    expect(inboxCount({ incoming: [who], challenges: [{ ...who, gameId: 'x', base: 600, inc: 0 }], turns: 3, races: 1 })).toBe(5);
  });
});
