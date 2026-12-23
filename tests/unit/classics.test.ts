import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { CLASSICS } from '../../src/content/classics';

describe('famous games', () => {
  it.each(CLASSICS)('$id is legal from the first move and ends in mate', (g) => {
    const c = new Chess();
    for (const san of g.moves.split(' ')) expect(() => c.move(san, { strict: true })).not.toThrow();
    expect(c.isCheckmate()).toBe(true);
  });
});
