// Master games -> public/library/v1/<id>.txt (one game a line) + index.json.
// Usage: node scripts/build-library.mjs --in D:/shatranj-shala-data/pgn/events
// Source: event files from pgnmentor.com (free to download). Only facts are kept: names, year, round, result and moves.
// Every game is replayed with chess.js; anything that does not replay is dropped and counted.
import { readFileSync, writeFileSync, readdirSync, rmSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { Chess } from 'chess.js';
import { pack } from '../src/library/codec.ts';
import { SHELVES, NAMES } from './content/library-shelves.mjs';

const at = process.argv.indexOf('--in');
const IN = at > 0 ? process.argv[at + 1] : 'D:/shatranj-shala-data/pgn/events';
const OUT = 'public/library/v1';

const read = (id) => readFileSync(join(IN, `${id}.pgn`), 'latin1').replace(/\r/g, '');
export const games = (text) => text.split(/\n(?=\[Event )/).map((g) => {
  const h = Object.fromEntries([...g.matchAll(/^\[(\w+) "([^"]*)"\]/gm)].map((m) => [m[1], m[2]]));
  return { h, body: g.replace(/^\[[^\n]*\]\s*$/gm, '').replace(/\{[^}]*\}/g, ' ').replace(/\s+/g, ' ').trim() };
}).filter((g) => g.h.White && g.body);

// "Anand,V" and "Anand, Viswanathan" are one player: the longest first name seen with that surname and initial wins
const full = new Map();
for (const f of readdirSync(IN)) for (const m of read(f.replace('.pgn', '')).matchAll(/^\[(?:White|Black) "([^",]+), ?([^"]+)"\]/gm)) {
  const k = `${m[1]}|${m[2][0]}`;
  const names = full.get(k) ?? new Map();
  names.set(m[2], (names.get(m[2]) ?? 0) + 1);
  full.set(k, names);
}
export function nameOf(raw) {
  const [last, first = ''] = raw.split(/, ?/);
  if (!first) return NAMES[raw] ?? raw;
  const known = [...(full.get(`${last}|${first[0]}`) ?? new Map([[first, 1]]))].filter(([n]) => n.length > 2 && !/^\w\.?$/.test(n)).sort((a, b) => b[1] - a[1])[0]?.[0];
  const pick = first.length > 2 ? first : known ?? first;
  const plain = `${pick.replace(/(?<=\w{2,}) \w\.?$/, '')} ${last}`.trim();
  return NAMES[plain] ?? NAMES[`${last}, ${first}`] ?? plain;
}

const RESULT = { '1-0': 'w', '0-1': 'b', '1/2-1/2': 'd' };
/** null when the score does not replay or is only a fragment. */
export function row(g) {
  const c = new Chess();
  try { c.loadPgn(g.body.replace(/(1-0|0-1|1\/2-1\/2|\*)\s*$/, '').trim()); } catch { return null; }
  const moves = c.history({ verbose: true }).map((m) => m.from + m.to + (m.promotion ?? ''));
  if (moves.length < 8 || !RESULT[g.h.Result]) return null;
  return { w: nameOf(g.h.White), b: nameOf(g.h.Black), y: (g.h.Date ?? '').slice(0, 4), r: (g.h.Round ?? '').replace('?', ''), res: RESULT[g.h.Result], we: g.h.WhiteElo ?? '', be: g.h.BlackElo ?? '', moves };
}

if (process.argv[1].endsWith('build-library.mjs')) {
  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(OUT, { recursive: true });
  const seen = new Set();
  const shelves = [];
  let dropped = 0, twice = 0, total = 0, bytes = 0;
  for (const s of SHELVES) {
    const rows = [];
    for (const f of s.files) for (const g of games(read(f))) {
      const x = row(g);
      if (!x) { dropped++; continue; }
      const key = `${x.w}|${x.b}|${x.moves.join('')}`;
      if (seen.has(key)) { twice++; continue; }
      seen.add(key);
      rows.push(x);
    }
    if (!rows.length) { console.log('empty shelf', s.id); continue; }
    const text = rows.map((x) => [x.w, x.b, x.y, x.r, x.res, x.we, x.be, pack(x.moves)].join('\t')).join('\n');
    writeFileSync(join(OUT, `${s.id}.txt`), text);
    const score = new Map();
    for (const x of rows) for (const [n, v] of [[x.w, x.res === 'w' ? 1 : x.res === 'd' ? 0.5 : 0], [x.b, x.res === 'b' ? 1 : x.res === 'd' ? 0.5 : 0]]) score.set(n, (score.get(n) ?? 0) + v);
    const players = {};
    for (const x of rows) for (const n of [x.w, x.b]) players[n] = (players[n] ?? 0) + 1;
    shelves.push({ id: s.id, kind: s.kind, title: s.title, year: s.year, place: s.place ?? '', n: rows.length, players, top: [...score].sort((a, b) => b[1] - a[1])[0][0] });
    total += rows.length; bytes += text.length;
  }
  writeFileSync(join(OUT, 'index.json'), JSON.stringify({ source: 'pgnmentor.com', shelves }));
  console.log({ shelves: shelves.length, total, dropped, twice, kb: Math.round(bytes / 1024), indexKb: Math.round(JSON.stringify(shelves).length / 1024) });
}
