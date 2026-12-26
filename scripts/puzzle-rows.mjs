// The Lichess puzzle file, read row by row, and one row turned into the puzzle the app plays. Used by the two import scripts.
import fs from 'node:fs';
import zlib from 'node:zlib';
import { Chess } from 'chess.js';

const at = process.argv.indexOf('--in');
const IN = at > 0 ? process.argv[at + 1] : 'D:/shatranj-shala-data/lichess_db_puzzle.csv.zst';
if (!fs.existsSync(IN)) { console.error(`Input not found: ${IN}`); process.exit(1); }
if (typeof zlib.createZstdDecompress !== 'function') { console.error('This Node has no zstd support. Use Node 22.15+ or 24.'); process.exit(1); }

// The file is a chain of zstd frames, each preceded by a small "skippable" frame holding that frame's
// compressed size (pzstd layout). Node's stream decoder stops at the first skippable frame, so read
// the chain by hand and decompress one frame at a time.
function* csvLines(file) {
  const fd = fs.openSync(file, 'r');
  const size = fs.fstatSync(fd).size;
  const head = Buffer.alloc(12);
  let pos = 0, rest = '';
  while (pos < size) {
    fs.readSync(fd, head, 0, 8, pos);
    const magic = head.readUInt32LE(0);
    let frameLen;
    if ((magic & 0xfffffff0) === 0x184d2a50) {
      const skipLen = head.readUInt32LE(4);
      if (skipLen === 4) { // pzstd: next frame's compressed size
        fs.readSync(fd, head, 8, 4, pos + 8);
        frameLen = head.readUInt32LE(8);
        pos += 12;
      } else { pos += 8 + skipLen; continue; }
    } else {
      frameLen = size - pos; // plain zstd: everything left
    }
    const buf = Buffer.alloc(frameLen);
    fs.readSync(fd, buf, 0, frameLen, pos);
    pos += frameLen;
    const text = rest + zlib.zstdDecompressSync(buf).toString('utf8');
    const lines = text.split('\n');
    rest = lines.pop();
    for (const l of lines) yield l.endsWith('\r') ? l.slice(0, -1) : l;
  }
  fs.closeSync(fd);
  if (rest) yield rest;
}

/** Every row as { column: text }. The file has no quoted fields. */
export function* rows() {
  let names = null;
  for (const line of csvLines(IN)) {
    const f = line.split(',');
    if (!names) names = f;
    else if (line) yield Object.fromEntries(names.map((n, i) => [n, f[i]]));
  }
}

const play = (game, m) => game.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] });
/** The puzzle, with the opponent's move already played, or null when a move is illegal or the line does not end on the player's move. */
export function toPuzzle(r) {
  const [first, ...solution] = r.Moves.split(' ');
  if (solution.length % 2 === 0) return null;
  try {
    const game = new Chess(r.FEN);
    play(game, first);
    const fen = game.fen();
    for (const m of solution) play(game, m);
    return { id: r.PuzzleId, fen, solution, rating: +r.Rating, themes: r.Themes.split(' ').filter(Boolean), popularity: +r.Popularity, nbPlays: +r.NbPlays, gameUrl: r.GameUrl };
  } catch { return null; }
}
