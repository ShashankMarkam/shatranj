// Lichess puzzle CSV (zst) -> public/puzzles/theme-<id>.json + index.json
// Usage: node scripts/import-puzzles.mjs --in "D:/shatranj-shala-data/lichess_db_puzzle.csv.zst"
// Streams the file, keeps good puzzles, picks up to PER_CELL per (theme, level) by a stable hash,
// checks every move with chess.js, and writes one file per theme. Re-running gives the same files.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { rows, toPuzzle } from './puzzle-rows.mjs';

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

const stats = { rows: 0, lowPopularity: 0, fewPlays: 0, highDeviation: 0, kept: 0, badRating: 0 };
const themeSeen = new Map(); // every tag with counts (kept rows only)
const cells = new Map(); // "theme|level" -> [{h, row}]

for (const row of rows()) {
  stats.rows++;
  const pop = +row.Popularity, plays = +row.NbPlays, rd = +row.RatingDeviation, rating = +row.Rating;
  if (!(pop > MIN_POPULARITY)) { stats.lowPopularity++; continue; }
  if (!(plays >= MIN_PLAYS)) { stats.fewPlays++; continue; }
  if (!(rd <= MAX_RD)) { stats.highDeviation++; continue; }
  const level = levelOf(rating);
  if (!level) { stats.badRating++; continue; }
  stats.kept++;
  const rec = { h: hash(row.PuzzleId), row };
  for (const th of row.Themes.split(' ').filter(Boolean)) {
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
    const p = toPuzzle(r.row);
    if (p) picked.push(p); else illegal++;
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
