// Usage: node scripts/merge-keys.mjs keys.json  where keys.json is {"en":{...},"hi":{...}}.
// Adds the keys to en.json and hi.json (keeping the files' 2-space JSON) and lists every new Hindi key in hi._review.
import { readFileSync, writeFileSync } from 'node:fs';
const add = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const read = (p) => JSON.parse(readFileSync(p, 'utf8'));
const en = read('src/i18n/en.json');
const hi = read('src/i18n/hi.json');
Object.assign(en, add.en);
const review = new Set(hi._review ?? []);
for (const [k, v] of Object.entries(add.hi ?? {})) { hi[k] = v; review.add(k); }
hi._review = [...review].sort();
writeFileSync('src/i18n/en.json', JSON.stringify(en, null, 2) + '\n');
writeFileSync('src/i18n/hi.json', JSON.stringify(hi, null, 2) + '\n');
console.log(`en +${Object.keys(add.en).length}, hi +${Object.keys(add.hi ?? {}).length}`);
