// Lichess puzzles that came out of a known opening -> public/puzzles/opening-<family>.json and how many each family has (src/openings/tactics.json).
// Usage: node scripts/import-opening-puzzles.mjs --in "D:/shatranj-shala-data/lichess_db_puzzle.csv.zst"
import { readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { rows, toPuzzle } from './puzzle-rows.mjs';

const BANDS = [1000, 1400, 1800, 2200, 9999]; // so every strength finds some at its level
const EACH = 12;
const families = new Set(JSON.parse(readFileSync('public/openings/openings.json', 'utf8')).families.map((f) => f[0]));
/** Names the puzzle file uses for openings our library calls something else. */
const ALSO = { 'russian-game': 'petrovs-defense', 'englund-gambit-complex': 'englund-gambit', 'englund-gambit-complex-declined': 'englund-gambit-declined', 'giuoco-piano': 'italian-game' };
const found = new Map(), unknown = new Map();
for (const r of rows()) {
  if (!r.OpeningTags || +r.Popularity < 85 || +r.NbPlays < 200 || +r.RatingDeviation > 90) continue;
  const tag = r.OpeningTags.split(' ')[0].toLowerCase().replaceAll('_', '-').replace(/[^a-z0-9-]/g, '');
  const fam = ALSO[tag] ?? tag;
  if (!families.has(fam)) { unknown.set(fam, (unknown.get(fam) ?? 0) + 1); continue; }
  const key = `${fam}|${BANDS.findIndex((top) => +r.Rating < top)}`;
  const list = found.get(key) ?? found.set(key, []).get(key);
  // the closer to the opening the better, then the most played
  list.push({ r, late: +r.FEN.split(' ')[5] > 12 ? 1 : 0 });
  if (list.length > 400) { list.sort((a, b) => a.late - b.late || b.r.NbPlays - a.r.NbPlays); list.length = 60; }
}
for (const f of readdirSync('public/puzzles')) if (f.startsWith('opening-')) unlinkSync(`public/puzzles/${f}`);
const counts = {};
for (const fam of [...families].sort()) {
  const set = BANDS.flatMap((_, i) => (found.get(`${fam}|${i}`) ?? []).sort((a, b) => a.late - b.late || b.r.NbPlays - a.r.NbPlays).map((x) => toPuzzle(x.r)).filter(Boolean).slice(0, EACH));
  if (set.length < 10) continue; // too few for one round
  counts[fam] = set.length;
  writeFileSync(`public/puzzles/opening-${fam}.json`, JSON.stringify(set.sort((a, b) => a.rating - b.rating)));
}
writeFileSync('src/openings/tactics.json', JSON.stringify(counts) + '\n');
console.log(Object.keys(counts).length, 'of', families.size, 'families,', Object.values(counts).reduce((a, b) => a + b, 0), 'puzzles');
console.log('names we do not have:', [...unknown].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, n]) => `${k} ${n}`).join(', '));
