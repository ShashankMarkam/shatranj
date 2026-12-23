import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
// @ts-expect-error: plain JS module without types
import { checkLesson } from '../../scripts/lesson-checks.mjs';
import { findUnit } from '../../src/content/levels';

const root = process.cwd(); // vitest runs from the project folder
const en = JSON.parse(readFileSync(join(root, 'src/i18n/en.json'), 'utf8'));
const hi = JSON.parse(readFileSync(join(root, 'src/i18n/hi.json'), 'utf8'));
const hasKey = (k: string) => typeof en[k] === 'string' && typeof hi[k] === 'string';
const read = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const run = (lesson: unknown, fileId: string) =>
  checkLesson(lesson, { fileId, findUnit, hasKey }) as { errors: string[]; warnings: string[] };

describe('lesson validator', () => {
  it('passes every real lesson', () => {
    const dir = join(root, 'src/content/lessons');
    for (const f of readdirSync(dir)) {
      expect(run(read(join(dir, f)), f.replace('.json', '')).errors).toEqual([]);
    }
  }, 60000);

  it('catches the deliberately broken fixture lesson', () => {
    const broken = read(join(root, 'tests/fixtures/broken-lessons/L1-U05-01.json'));
    const { errors } = run(broken, 'L1-U05-01');
    const text = errors.join('\n');
    expect(text).toMatch(/correct move d3c6 is illegal/);
    expect(text).toMatch(/targets .* != legal moves of d4/);
    expect(text).toMatch(/missing mating moves: a1g7/);
    expect(text).toMatch(/line move 2 \(e8e6\) is illegal/);
    expect(text).toMatch(/needs exactly one king per side/);
  });
});
