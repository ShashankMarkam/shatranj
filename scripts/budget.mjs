// Fails when the first load gets too heavy for a 2 GB phone. Run after `npm run build`.
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const LIMIT_KB = 350; // gzipped entry script; the first load was 451 KB before screens and Hindi were split out
const html = readFileSync('dist/index.html', 'utf8');
const entry = /<script[^>]+src="\/?(assets\/index-[^"]+\.js)"/.exec(html)?.[1];
if (!entry) { console.error('budget: could not find the entry script in dist/index.html'); process.exit(1); }
const kb = Math.round(gzipSync(readFileSync(`dist/${entry}`)).length / 1024);
console.log(`budget: entry script ${entry} is ${kb} KB gzipped (limit ${LIMIT_KB} KB)`);
if (kb > LIMIT_KB) { console.error('budget: over the limit. Load the new code on demand (see page() in src/app/router.tsx).'); process.exit(1); }
