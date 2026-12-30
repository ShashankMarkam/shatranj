// Fails when the first load gets too heavy for a 2 GB phone. Run after `npm run build`.
import { readdirSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const LIMIT_KB = 350; // gzipped entry script; the first load was 451 KB before screens and Hindi were split out
const html = readFileSync('dist/index.html', 'utf8');
const entry = /<script[^>]+src="\/?(assets\/index-[^"]+\.js)"/.exec(html)?.[1];
if (!entry) { console.error('budget: could not find the entry script in dist/index.html'); process.exit(1); }
const kb = Math.round(gzipSync(readFileSync(`dist/${entry}`)).length / 1024);
console.log(`budget: entry script ${entry} is ${kb} KB gzipped (limit ${LIMIT_KB} KB)`);
if (kb > LIMIT_KB) { console.error('budget: over the limit. Load the new code on demand (see page() in src/app/router.tsx).'); process.exit(1); }
// The build may only shorten the styles. If it wraps a list of rules in :is(), old rules start to win over newer ones and
// the published site no longer looks like the one that was checked (see cssTarget in vite.config.ts).
const css = readdirSync('dist/assets').filter((f) => f.endsWith('.css')).map((f) => readFileSync(`dist/assets/${f}`, 'utf8')).join('');
const wrapped = css.match(/(?<=[{}]):is\((?:[^(){}]|\([^(){}]*(?:\([^(){}]*\)[^(){}]*)*\))*\)(?=\{)/g)?.filter((r) => r.includes(':has(')) ?? [];
if (wrapped.length) { console.error(`budget: the build changed the strength of ${wrapped.length} style rules, e.g. ${wrapped[0].slice(0, 120)}`); process.exit(1); }
