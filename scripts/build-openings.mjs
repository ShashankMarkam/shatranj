// Lichess openings TSV (a-e.tsv, CC0) -> public/openings/openings.json
// Run: npm run openings   (the TSV files live outside the repo, in D:/shatranj-shala-data/openings)
// Every line is replayed with chess.js, so an illegal or mis-typed move fails the build (brief rule 3).
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { Chess } from 'chess.js';

const args = process.argv.slice(2);
const inDir = args.includes('--in') ? args[args.indexOf('--in') + 1] : 'D:/shatranj-shala-data/openings';
const outFile = 'public/openings/openings.json';

// Opening families that Black plays (defences and Black gambits); everything else is learned as White.
const BLACK = new Set([
  'Sicilian Defense', 'French Defense', 'Caro-Kann Defense', "Queen's Gambit Declined", "Queen's Gambit Accepted",
  "King's Indian Defense", 'Nimzo-Indian Defense', 'Semi-Slav Defense', 'Slav Defense', 'Dutch Defense', 'Benoni Defense',
  'Grünfeld Defense', "Queen's Indian Defense", 'Alekhine Defense', 'Indian Defense', "King's Gambit Declined",
  "Petrov's Defense", 'Scandinavian Defense', 'Philidor Defense', 'Nimzowitsch Defense', 'Modern Defense',
  'Pterodactyl Defense', 'Pirc Defense', 'Tarrasch Defense', 'Neo-Grünfeld Defense', 'Bogo-Indian Defense',
  'Old Indian Defense', 'Rat Defense', 'Englund Gambit', 'Englund Gambit Declined', 'Latvian Gambit',
  'Latvian Gambit Accepted', 'Benko Gambit', 'Benko Gambit Accepted', 'Benko Gambit Declined', 'Owen Defense',
  'English Defense', 'Czech Defense', 'Elephant Gambit', 'Budapest Defense', 'Albin Countergambit', 'Chigorin Defense',
  'Hippopotamus Defense', 'Portuguese Opening', 'Mikenas Defense', 'Lithuanian Defense', 'St. George Defense',
  'Borg Defense', 'Polish Defense', 'Norwegian Defense', 'Duras Gambit', 'Fried Fox Defense', 'Hungarian Defense',
  'Pseudo-Sicilian Defense', 'Semi-Slav Defense Accepted', 'Blumenfeld Countergambit', 'Blumenfeld Countergambit Accepted', 'Slav Indian', "Queen's Indian Accelerated", 'Montevideo Defense', 'Anglo-Indian Defense', 'Mexican Defense', 'Colle System: Rhamphorhynchus Defense',
]);
const isBlack = (name) => BLACK.has(name) || BLACK.has(name.replace(/,.*$/, '')) || (/ Defen[cs]e$/.test(name) && !/Gambit|Attack|Opening|Game|System/.test(name) && !name.includes(','));

// The best-known families, in a sensible order: they float to the top of "Featured".
const FEATURED = [
  'Italian Game', 'Ruy Lopez', 'Sicilian Defense', "Queen's Gambit", 'London System', 'French Defense', 'Caro-Kann Defense', "Queen's Gambit Declined",
  "Queen's Gambit Accepted", "King's Indian Defense", 'English Opening', 'Scotch Game', 'Nimzo-Indian Defense',
  'Slav Defense', 'Semi-Slav Defense', 'Grünfeld Defense', "Queen's Indian Defense", 'Scandinavian Defense',
  'Pirc Defense', "Petrov's Defense", 'Vienna Game', "King's Gambit Accepted", 'Four Knights Game', 'Dutch Defense',
  'Catalan Opening', 'Réti Opening', 'Alekhine Defense', 'Philidor Defense', "Bishop's Opening", 'Benoni Defense',
  'Modern Defense', 'Bird Opening', 'Trompowsky Attack', 'Torre Attack', 'Benko Gambit', 'Englund Gambit',
];

const slug = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const rows = [];
for (const f of 'abcde') {
  const p = join(inDir, `${f}.tsv`);
  if (!existsSync(p)) { console.error(`missing ${p}`); process.exit(1); }
  for (const line of readFileSync(p, 'utf8').split(/\r?\n/).slice(1)) {
    if (!line.trim()) continue;
    const [eco, name, pgn] = line.split('\t');
    if (!eco || !name || !pgn) throw new Error(`bad row: ${line}`);
    rows.push({ eco, name, pgn });
  }
}

const families = new Map(); // name -> { id, name, side, featured, ecos:Set }
const ids = new Set();
const lines = [];
let maxPly = 0;
for (const r of rows) {
  const colon = r.name.indexOf(':');
  const famName = colon < 0 ? r.name : r.name.slice(0, colon);
  const variation = colon < 0 ? '' : r.name.slice(colon + 1).trim();
  const chess = new Chess();
  const uci = [];
  for (const tok of r.pgn.split(/\s+/)) {
    if (!tok || /^\d+\.(\.\.)?$/.test(tok)) continue;
    const m = chess.move(tok.replace(/^\d+\.+/, ''));
    if (!m) throw new Error(`illegal move "${tok}" in ${r.name} (${r.pgn})`);
    uci.push(m.from + m.to + (m.promotion ?? ''));
  }
  if (uci.length === 0) throw new Error(`empty line ${r.name}`);
  maxPly = Math.max(maxPly, uci.length);
  let fam = families.get(famName);
  if (!fam) {
    fam = { id: slug(famName), name: famName, side: isBlack(famName) ? 'b' : 'w', featured: FEATURED.indexOf(famName) + 1, eco: r.eco };
    families.set(famName, fam);
  }
  let id = slug(r.name);
  if (ids.has(id)) id = `${id}-${r.eco.toLowerCase()}`;
  let n = 2;
  while (ids.has(id)) id = `${slug(r.name)}-${n++}`;
  ids.add(id);
  lines.push([id, fam.id, r.eco, variation, uci.join(' '), chess.fen().split(' ')[0]]);
}

for (const name of FEATURED) if (!families.has(name)) throw new Error(`featured family not in data: ${name}`);
const famList = [...families.values()];
const famIds = new Set(famList.map((f) => f.id));
if (famIds.size !== famList.length) throw new Error('two families share a slug');

mkdirSync('public/openings', { recursive: true });
const out = { v: 1, families: famList.map((f) => [f.id, f.name, f.side, f.featured, f.eco]), lines };
const json = JSON.stringify(out);
writeFileSync(outFile, json);
console.log(`openings: ${famList.length} families, ${lines.length} lines (longest ${maxPly} plies), ${(json.length / 1024).toFixed(0)} KB`);
console.log(`black-side families: ${famList.filter((f) => f.side === 'b').length}, featured: ${famList.filter((f) => f.featured).length}`);
