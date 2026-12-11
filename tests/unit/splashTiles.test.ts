import { describe, expect, it } from 'vitest';
import { buildTiles } from '../../src/ui/splashTiles';

const SIZES: [number, number][] = [[360, 740], [320, 568], [412, 915], [768, 1024], [1280, 800], [1920, 1080], [2560, 1440]];

describe('intro tile grid', () => {
  it.each(SIZES)('%ix%i: no two touching tiles (8 directions) share a colour or are identical', (w, h) => {
    const { cols, rows, tiles } = buildTiles(w, h);
    expect(tiles).toHaveLength(cols * rows);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const a = tiles[r * cols + c];
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (!dr && !dc) continue;
            const rr = r + dr, cc = c + dc;
            if (rr < 0 || rr >= rows || cc < 0 || cc >= cols) continue;
            const b = tiles[rr * cols + cc];
            expect(a.bgIndex, `${r},${c} vs ${rr},${cc}`).not.toBe(b.bgIndex);
            expect(a.bgIndex === b.bgIndex && a.shapeIndex === b.shapeIndex).toBe(false);
          }
        }
      }
    }
  });
  it.each(SIZES)('%ix%i: a piece shape never repeats side by side or one above the other', (w, h) => {
    const { cols, rows, tiles } = buildTiles(w, h);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const a = tiles[r * cols + c];
        if (c + 1 < cols) expect(a.shapeIndex).not.toBe(tiles[r * cols + c + 1].shapeIndex);
        if (r + 1 < rows) expect(a.shapeIndex).not.toBe(tiles[(r + 1) * cols + c].shapeIndex);
      }
    }
  });
  it('is the same every time for the same screen size', () => {
    expect(buildTiles(360, 740)).toEqual(buildTiles(360, 740));
  });
});
