import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readdirSync('src/styles').map((f) => readFileSync(`src/styles/${f}`, 'utf8')).join('\n');
const rules = css.split('}').filter((r) => !r.includes('.evalbar span')).join('}');

describe('one scale for text and corners', () => {
  it('has no text size outside the --fs steps', () => {
    expect(rules.match(/font-size:\s*[\d.]+(px|rem)/g) ?? []).toEqual([]);
  });
  it('has no hand-picked corner size', () => {
    // var(), 0, 50% and the few hand-drawn shapes are fine; a px number is not
    expect((css.match(/border(-[a-z]+)*-radius:\s*[^;}]+/g) ?? []).filter((r) => /\dpx/.test(r) && !/22px$/.test(r))).toEqual([]);
  });
});
