// Checks that every i18n key used in src/ exists in en.json and hi.json,
// and that both files have the same keys. Brief sections 8.4 (item 8) and 15.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const load = (lang) => JSON.parse(readFileSync(join(root, 'src', 'i18n', `${lang}.json`), 'utf8'));
const en = load('en');
const hi = load('hi');
const review = Array.isArray(hi._review) ? hi._review : [];
const keysOf = (obj) => new Set(Object.keys(obj).filter((k) => k !== '_review'));
const enKeys = keysOf(en);
const hiKeys = keysOf(hi);

const errors = [];
const warnings = [];

for (const k of enKeys) if (!hiKeys.has(k)) errors.push(`missing in hi.json: ${k}`);
for (const k of hiKeys) if (!enKeys.has(k)) errors.push(`missing in en.json: ${k}`);
for (const k of review) if (!hiKeys.has(k)) warnings.push(`_review lists unknown key: ${k}`);
for (const k of enKeys) {
  if (hiKeys.has(k) && en[k] === hi[k] && !k.startsWith('lang.') && !k.startsWith('site.') && !/^[A-Z0-9 ]+:? ?\{\{/.test(en[k])) {
    warnings.push(`hi.json value same as English (untranslated?): ${k}`);
  }
}

// Collect keys referenced in source: t('key'), titleKey="key", and "...Key": "key" in lesson JSON.
function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (['.ts', '.tsx', '.json'].includes(extname(p)) && !p.includes(join('src', 'i18n'))) out.push(p);
  }
  return out;
}
const patterns = [
  /\bt\(\s*['"]([^'"`]+)['"]/g,
  /\b\w*Key\s*=\s*["']([^"']+)["']/g,
  /"\w*Key"\s*:\s*"([^"]+)"/g,
];
const used = new Map();
for (const file of walk(join(root, 'src'))) {
  const text = readFileSync(file, 'utf8');
  for (const re of patterns) {
    for (const m of text.matchAll(re)) {
      if (!used.has(m[1])) used.set(m[1], file);
    }
  }
}
for (const [k, file] of used) {
  if (!enKeys.has(k) && !enKeys.has(k + '_other')) errors.push(`key used in ${file.slice(root.length)} is not in en.json: ${k}`);
}

console.log(`i18n: ${enKeys.size} keys in en.json, ${hiKeys.size} in hi.json, ${used.size} literal keys used in src.`);
if (review.length) console.log(`i18n: ${review.length} Hindi strings marked for native-speaker review (_review).`);
for (const w of warnings) console.warn(`warning: ${w}`);
if (errors.length) {
  for (const e of errors) console.error(`error: ${e}`);
  process.exit(1);
}
console.log('i18n: OK');
