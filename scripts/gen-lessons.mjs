// Generates the lesson JSON files, merges their text into en.json / hi.json, and rewrites src/content/TODO.md.
// Usage: node scripts/gen-lessons.mjs
// Lesson sources live in scripts/content/*.mjs. Existing hand-written lessons (L1-U05-01, L2-U03-01, L3-U01-01) are
// never touched: only ids that appear in a source file are written.
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { buildLesson } from './content-dsl.mjs';
import { ALL_UNITS } from '../src/content/levels.ts';

const root = fileURLToPath(new URL('..', import.meta.url));
const srcDir = join(root, 'scripts', 'content');
const lessonDir = join(root, 'src', 'content', 'lessons');
const enPath = join(root, 'src', 'i18n', 'en.json');
const hiPath = join(root, 'src', 'i18n', 'hi.json');

const en = JSON.parse(readFileSync(enPath, 'utf8'));
const hi = JSON.parse(readFileSync(hiPath, 'utf8'));
const review = new Set(hi._review ?? []);

const defs = [];
for (const f of readdirSync(srcDir).filter((x) => x.endsWith('.mjs')).sort()) {
  const mod = await import(pathToFileURL(join(srcDir, f)).href);
  defs.push(...(mod.lessons ?? [])); // openings-i18n.mjs holds text, not lessons
}

const ids = new Set();
let exerciseCount = 0;
for (const def of defs) {
  if (ids.has(def.id)) throw new Error(`duplicate lesson ${def.id}`);
  ids.add(def.id);
  // drop old text for this lesson, then write the new text
  for (const k of Object.keys(en)) if (k.startsWith(`lesson.${def.id}.`)) delete en[k];
  for (const k of Object.keys(hi)) if (k.startsWith(`lesson.${def.id}.`)) delete hi[k];
  for (const k of [...review]) if (k.startsWith(`lesson.${def.id}.`)) review.delete(k);

  const { lesson, text } = buildLesson(def);
  exerciseCount += lesson.exercises.length;
  writeFileSync(join(lessonDir, `${def.id}.json`), JSON.stringify(lesson, null, 2) + '\n');
  for (const [key, [e, h]] of Object.entries(text)) {
    en[key] = e;
    hi[key] = h;
    review.add(key);
  }
}

hi._review = [...review];
writeFileSync(enPath, JSON.stringify(en, null, 2) + '\n');
writeFileSync(hiPath, JSON.stringify(hi, null, 2) + '\n');

// TODO.md: every planned lesson id with no file yet
const written = new Set(readdirSync(lessonDir).filter((f) => f.endsWith('.json')).map((f) => f.replace('.json', '')));
let todo = '# Lessons not written yet\n\nThe validator accepts a planned lesson id only if it has a file in `lessons/` or is listed here.\nThis file is rewritten by `npm run lessons` (scripts/gen-lessons.mjs); remove nothing by hand.\n';
let left = 0;
for (const u of ALL_UNITS) {
  const missing = u.lessonIds.filter((id) => !written.has(id));
  if (!missing.length) continue;
  left += missing.length;
  todo += `\n## ${u.id}\n${missing.map((id) => `- ${id}`).join('\n')}\n`;
}
writeFileSync(join(root, 'src', 'content', 'TODO.md'), todo);

console.log(`wrote ${defs.length} lessons (${exerciseCount} exercises); ${written.size} lesson files in total, ${left} still to write.`);
if (!existsSync(lessonDir)) throw new Error('lesson folder missing');
