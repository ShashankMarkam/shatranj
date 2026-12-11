// Flat piece silhouettes in a 64 x 64 box (original artwork).
const SHAPES: string[] = [
  // pawn
  'M32 8a9 9 0 1 0 .1 0zM24 29h16c0 6-2 10-4 13 6 3 10 8 10 16H18c0-8 4-13 10-16-2-3-4-7-4-13z',
  // rook
  'M16 8h8v7h6V8h4v7h6V8h8v18l-6 6v16l6 6v6H16v-6l6-6V32l-6-6z',
  // knight
  'M18 49C18 38 22 33 29 29C24 29 19 31 15 33C11 30 11 26 15 21C19 15 24 11 28 10L30 5L35 9C43 12 47 22 46 33C45 39 44 44 44 49zM14 49h34v8H14z',
  // bishop
  'M32 4a4.5 4.5 0 1 0 .1 0zM32 12c10 6 15 16 9 26 4 3 6 6 6 12H17c0-6 2-9 6-12-6-10-1-20 9-26zM13 52h38v6H13z',
  // queen
  'M32 4a4 4 0 1 0 .1 0zM9 18a3.5 3.5 0 1 0 .1 0zM55 18a3.5 3.5 0 1 0 .1 0zM12 22l9 22h22l9-22-11 9-9-17-9 17zM18 46h28l4 12H14z',
  // king
  'M30 2h4v6h6v4h-6v6h-4v-6h-6V8h6zM32 22c10 4 14 12 10 22 4 3 8 6 8 14H14c0-8 4-11 8-14-4-10 0-18 10-22z',
];

// Colours taken from the reference poster: [tile, piece, ornament].
const PALETTE: [string, string, string][] = [
  ['#1FC8B4', '#FFFFFF', ''], ['#2E5E52', '#F2ECDD', '#C9A24B'], ['#C8302C', '#FFFFFF', ''], ['#2A1F1A', '#E9E2D2', '#C9A24B'],
  ['#6B3E8F', '#15110F', '#C9A24B'], ['#17120F', '#E9E2D2', ''], ['#E8731A', '#15110F', '#F3C16A'], ['#F8F2CF', '#15110F', ''],
  ['#C9962E', '#15110F', ''], ['#F1B5AB', '#15110F', ''], ['#4FA3C7', '#FFFFFF', ''], ['#E8665D', '#15110F', '#F7B2A8'],
  ['#9BE22A', '#15110F', ''], ['#6F7F4A', '#15110F', '#CBBE86'], ['#36695F', '#15110F', '#C9A24B'], ['#7C3A22', '#15110F', '#E0A060'],
];

function rand(i: number, salt: number): number {
  let h = (i + 1) * 2654435761 + salt * 40503;
  h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

export interface Tile { bgIndex: number; shapeIndex: number; bg: string; fg: string; orn: string; shape: string; delay: number }

/**
 * Lays out the poster grid. Rules, checked against every neighbour that is already placed
 * (so they hold in all 8 directions): no touching tiles share a background colour, which also
 * rules out identical tiles; and a piece shape never repeats directly left/right or above/below.
 */
export function buildTiles(w: number, h: number): { cols: number; rows: number; tiles: Tile[] } {
  const size = Math.min(110, Math.max(56, w / 6));
  const cols = Math.ceil(w / size);
  const rows = Math.ceil(h / size);
  const cx = (cols - 1) / 2;
  const cy = (rows - 1) / 2;
  const tiles: Tile[] = [];
  const at = (r: number, c: number): Tile | undefined => (r < 0 || c < 0 || c >= cols ? undefined : tiles[r * cols + c]);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      const placed = [at(r, c - 1), at(r - 1, c - 1), at(r - 1, c), at(r - 1, c + 1)];
      const usedBg = new Set(placed.filter((t): t is Tile => !!t).map((t) => t.bgIndex));
      const bgOptions = PALETTE.map((_, k) => k).filter((k) => !usedBg.has(k));
      const bgIndex = bgOptions[Math.floor(rand(i, 1) * bgOptions.length)];
      const side = [at(r, c - 1), at(r - 1, c)];
      const usedShape = new Set(side.filter((t): t is Tile => !!t).map((t) => t.shapeIndex));
      const shapeOptions = SHAPES.map((_, k) => k).filter((k) => !usedShape.has(k));
      const shapeIndex = shapeOptions[Math.floor(rand(i, 2) * shapeOptions.length)];
      const [bg, fg, orn] = PALETTE[bgIndex];
      tiles.push({ bgIndex, shapeIndex, bg, fg, orn, shape: SHAPES[shapeIndex], delay: Math.round(Math.hypot(c - cx, r - cy) * 25) });
    }
  }
  return { cols, rows, tiles };
}
