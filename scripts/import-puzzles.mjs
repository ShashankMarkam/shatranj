// Lichess puzzle CSV (zst) -> public/puzzles/theme-<id>.json + index.json
// Usage: node scripts/import-puzzles.mjs --in "D:/shatranj-shala-data/lichess_db_puzzle.csv.zst"
// Streams the file, keeps good puzzles, picks up to PER_CELL per (theme, level) by a stable hash,
// checks every move with chess.js, and writes one file per theme. Re-running gives the same files.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { Chess } from 'chess.js';

const args = process.argv.slice(2);
const inIdx = args.indexOf('--in');
const IN = inIdx >= 0 ? args[inIdx + 1] : 'D:/shatranj-shala-data/lichess_db_puzzle.csv.zst';
const OUT = path.resolve('public/puzzles');
const PER_CELL = 150; // per theme and level
const MIN_THEME_TOTAL = 1000; // a theme needs this many picks to become a category
const MAX_FILE_BYTES = 25 * 1024 * 1024; // Cloudflare Pages per-file limit
const SKIP_THEMES = new Set(['master', 'masterVsMaster', 'superGM']); // about the players, not the position
const MIN_POPULARITY = 50, MIN_PLAYS = 100, MAX_RD = 90; // assumptions, see the printed counts

// Disjoint rating bands, one per level (the brief's bands overlap, so they cannot split puzzles).
export const LEVEL_BANDS = [
  [0, 599], [600, 799], [800, 1199], [1200, 1449], [1450, 1699],
  [1700, 1899], [1900, 2099], [2100, 2299], [2300, 2499], [2500, 9999],
];
const levelOf = (r) => LEVEL_BANDS.findIndex(([a, b]) => r >= a && r <= b) + 1;

function hash(s) { // FNV-1a, stable across runs
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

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
let header = null, col = {};
const stats = { rows: 0, lowPopularity: 0, fewPlays: 0, highDeviation: 0, kept: 0, badRating: 0 };
const themeSeen = new Map(); // every tag with counts (kept rows only)
const cells = new Map(); // "theme|level" -> [{h, row}]

for (const line of csvLines(IN)) {
  if (!header) { header = line.split(','); header.forEach((n, i) => (col[n] = i)); continue; }
  if (!line) continue;
  stats.rows++;
  const f = line.split(','); // Lichess puzzle CSV has no quoted fields
  const pop = +f[col.Popularity], plays = +f[col.NbPlays], rd = +f[col.RatingDeviation], rating = +f[col.Rating];
  if (!(pop > MIN_POPULARITY)) { stats.lowPopularity++; continue; }
  if (!(plays >= MIN_PLAYS)) { stats.fewPlays++; continue; }
  if (!(rd <= MAX_RD)) { stats.highDeviation++; continue; }
  const level = levelOf(rating);
  if (!level) { stats.badRating++; continue; }
  stats.kept++;
  const id = f[col.PuzzleId];
  const h = hash(id);
  const themes = f[col.Themes].split(' ').filter(Boolean);
  const rec = { h, id, fen: f[col.FEN], moves: f[col.Moves], rating, themes, pop, plays, game: f[col.GameUrl] };
  for (const th of themes) {
    themeSeen.set(th, (themeSeen.get(th) ?? 0) + 1);
    if (SKIP_THEMES.has(th)) continue;
    const key = `${th}|${level}`;
    let arr = cells.get(key);
    if (!arr) cells.set(key, (arr = []));
    arr.push(rec);
    if (arr.length > PER_CELL * 3) { arr.sort((a, b) => a.h - b.h); arr.length = PER_CELL * 2; }
  }
}

if (stats.rows === 0) { console.error('No rows read: nothing written.'); process.exit(1); }
console.log('Rows read:', stats.rows);
console.log('Removed: popularity <=', MIN_POPULARITY, stats.lowPopularity, '| plays <', MIN_PLAYS, stats.fewPlays, '| deviation >', MAX_RD, stats.highDeviation);
console.log('Kept:', stats.kept);
console.log('\nAll theme tags (kept rows):');
for (const [t, n] of [...themeSeen].sort((a, b) => b[1] - a[1])) console.log(' ', t.padEnd(22), n);

// Pick, validate, group by theme.
const byTheme = new Map();
let illegal = 0;
for (const [key, arr] of cells) {
  const [theme, lv] = key.split('|');
  arr.sort((a, b) => a.h - b.h);
  const picked = [];
  for (const r of arr) {
    if (picked.length >= PER_CELL) break;
    const mv = r.moves.split(' ');
    const game = new Chess();
    let ok = true;
    try {
      game.load(r.fen);
      game.move({ from: mv[0].slice(0, 2), to: mv[0].slice(2, 4), promotion: mv[0][4] });
    } catch { ok = false; }
    let solution = mv.slice(1);
    if (ok) {
      try {
        for (const m of solution) game.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] });
      } catch { ok = false; }
    }
    if (!ok || solution.length % 2 === 0) { illegal++; continue; } // the line must end on the player's move
    const g = new Chess(r.fen); g.move({ from: mv[0].slice(0, 2), to: mv[0].slice(2, 4), promotion: mv[0][4] });
    picked.push({ id: r.id, fen: g.fen(), solution, rating: r.rating, themes: r.themes, popularity: r.pop, nbPlays: r.plays, gameUrl: r.game });
  }
  if (!byTheme.has(theme)) byTheme.set(theme, {});
  byTheme.get(theme)[lv] = picked;
}
console.log('\nSkipped for illegal or wrong-length lines:', illegal);

fs.mkdirSync(OUT, { recursive: true });
for (const f of fs.readdirSync(OUT)) if (f.startsWith('theme-') || f === 'index.json') fs.rmSync(path.join(OUT, f));
const index = { generated: new Date().toISOString().slice(0, 10), source: 'Lichess open database (CC0)', levelBands: LEVEL_BANDS, themes: [] };
const dropped = [];
for (const [theme, perLevel] of [...byTheme].sort()) {
  const all = Object.values(perLevel).flat();
  if (all.length < MIN_THEME_TOTAL) { dropped.push(`${theme} (${all.length})`); continue; }
  all.sort((a, b) => a.rating - b.rating || a.id.localeCompare(b.id));
  const json = JSON.stringify(all);
  const bytes = Buffer.byteLength(json);
  if (bytes > MAX_FILE_BYTES) throw new Error(`${theme} is ${bytes} bytes, over the 25 MiB limit`);
  const file = `theme-${theme}.json`;
  fs.writeFileSync(path.join(OUT, file), json);
  const counts = {};
  for (let l = 1; l <= 10; l++) counts[l] = perLevel[l]?.length ?? 0;
  index.themes.push({ id: theme, file, count: all.length, perLevel: counts, bytes, sha256: crypto.createHash('sha256').update(json).digest('hex') });
}
fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(index));
console.log(`\nWrote ${index.themes.length} themes (>= ${MIN_THEME_TOTAL} puzzles each):`);
for (const t of index.themes) console.log(' ', t.id.padEnd(22), String(t.count).padStart(5), ' per level:', Object.values(t.perLevel).join(' '), ' ', (t.bytes / 1024).toFixed(0) + ' KB');
console.log('Below the minimum, not written:', dropped.join(', ') || 'none');
