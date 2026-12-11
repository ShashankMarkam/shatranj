// Adds the opening library and trainer text to en.json and hi.json (Hindi goes into _review).
import { readFileSync, writeFileSync } from 'node:fs';
import { STRINGS, IDEAS } from './content/openings-i18n.mjs';

const enPath = 'src/i18n/en.json';
const hiPath = 'src/i18n/hi.json';
const en = JSON.parse(readFileSync(enPath, 'utf8'));
const hi = JSON.parse(readFileSync(hiPath, 'utf8'));
const review = new Set(hi._review ?? []);
let n = 0;
const put = (key, [e, h]) => {
  en[key] = e;
  hi[key] = h;
  review.add(key);
  n++;
};
for (const [k, v] of Object.entries(STRINGS)) put(k, v);
for (const [id, v] of Object.entries(IDEAS)) put(`opening.idea.${id}`, v);
hi._review = [...review].sort();
writeFileSync(enPath, JSON.stringify(en, null, 2) + '\n');
writeFileSync(hiPath, JSON.stringify(hi, null, 2) + '\n');
console.log(`added or updated ${n} strings`);
