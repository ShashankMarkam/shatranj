// Lesson validator (brief section 8.4). Fails the build on any error.
// Usage: node scripts/validate-lessons.mjs [--dir <lessons folder>]
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkLesson } from './lesson-checks.mjs';
import { ALL_UNITS, findUnit } from '../src/content/levels.ts';

const root = fileURLToPath(new URL('..', import.meta.url));
const dirArg = process.argv.indexOf('--dir');
const dir = dirArg > -1 ? process.argv[dirArg + 1] : join(root, 'src', 'content', 'lessons');
const isMainContent = dirArg === -1;

const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
const en = readJson(join(root, 'src', 'i18n', 'en.json'));
const hi = readJson(join(root, 'src', 'i18n', 'hi.json'));
const hasKey = (k) => typeof en[k] === 'string' && typeof hi[k] === 'string';

const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.json')) : [];
const errors = [];
const warnings = [];
const perUnit = new Map();
const written = new Set();

for (const file of files) {
  const fileId = basename(file, '.json');
  let lesson;
  try {
    lesson = readJson(join(dir, file));
  } catch (e) {
    errors.push(`${file}: not valid JSON (${e.message})`);
    continue;
  }
  const r = checkLesson(lesson, { fileId, findUnit, hasKey });
  errors.push(...r.errors);
  warnings.push(...r.warnings);
  written.add(fileId);
  const list = perUnit.get(lesson.unitId) ?? [];
  list.push(`${fileId} (${Array.isArray(lesson.exercises) ? lesson.exercises.length : 0} exercises)`);
  perUnit.set(lesson.unitId, list);
}

// 2. every planned lesson id has a file, or is listed in content/TODO.md
if (isMainContent) {
  const todoPath = join(root, 'src', 'content', 'TODO.md');
  const todo = existsSync(todoPath) ? readFileSync(todoPath, 'utf8') : '';
  let todoCount = 0;
  for (const u of ALL_UNITS) {
    for (const id of u.lessonIds) {
      if (written.has(id)) continue;
      if (todo.includes(id)) todoCount++;
      else errors.push(`${id}: no lesson file and not listed in src/content/TODO.md`);
    }
  }
  console.log(`lessons: ${written.size} written, ${todoCount} still to write (listed in src/content/TODO.md).`);
}

// 9. summary
for (const [unitId, list] of [...perUnit].sort()) console.log(`  ${unitId}: ${list.join(', ')}`);
for (const w of warnings) console.warn(`warning: ${w}`);
if (errors.length) {
  for (const e of errors) console.error(`error: ${e}`);
  console.error(`lessons: FAILED with ${errors.length} error(s).`);
  process.exit(1);
}
console.log('lessons: OK');
