// Builds public/puzzles/placement.json from the theme files (run after import-puzzles.mjs).
// ~60 puzzles per level, drawn from that level's rating band, preferring the level's placement themes.
// Deterministic: puzzles are ordered by a stable hash of their id.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { LEVELS } from '../src/content/levels.ts';

const DIR = path.resolve('public/puzzles');
const PER_LEVEL = 60;
const BANDS = [[0, 599], [600, 799], [800, 1199], [1200, 1449], [1450, 1699], [1700, 1899], [1900, 2099], [2100, 2299], [2300, 2499], [2500, 9999]];

function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

const index = JSON.parse(fs.readFileSync(path.join(DIR, 'index.json'), 'utf8'));
const byId = new Map();
for (const th of index.themes) for (const p of JSON.parse(fs.readFileSync(path.join(DIR, th.file), 'utf8'))) byId.set(p.id, p);
const all = [...byId.values()];

const out = {};
for (const lv of LEVELS) {
  const [lo, hi] = BANDS[lv.id - 1];
  const inBand = all.filter((p) => p.rating >= lo && p.rating <= hi).sort((a, b) => hash(a.id) - hash(b.id));
  const want = new Set(lv.placementThemes);
  const preferred = inBand.filter((p) => p.themes.some((t) => want.has(t)));
  const rest = inBand.filter((p) => !preferred.includes(p));
  const picked = [...preferred, ...rest].slice(0, PER_LEVEL);
  if (picked.length < PER_LEVEL) throw new Error(`Level ${lv.id} has only ${picked.length} placement puzzles`);
  out[lv.id] = picked.map((p) => ({ id: p.id, fen: p.fen, solution: p.solution, rating: p.rating, themes: p.themes, popularity: p.popularity, nbPlays: p.nbPlays, gameUrl: p.gameUrl }));
  console.log(`level ${lv.id}: ${picked.length} (${Math.min(preferred.length, PER_LEVEL)} with placement themes)`);
}
const json = JSON.stringify(out);
fs.writeFileSync(path.join(DIR, 'placement.json'), json);
index.placement = { file: 'placement.json', perLevel: PER_LEVEL, bytes: Buffer.byteLength(json), sha256: crypto.createHash('sha256').update(json).digest('hex') };
fs.writeFileSync(path.join(DIR, 'index.json'), JSON.stringify(index));
console.log('placement.json', (Buffer.byteLength(json) / 1024).toFixed(0), 'KB');
