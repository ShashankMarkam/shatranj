import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import en from '../../src/i18n/en.json';
import { PAGES } from '../../src/screens/Search';

// The page titles and addresses sit in an array, where check-i18n and the type checker cannot see them.
describe('search', () => {
  const router = readFileSync('src/app/router.tsx', 'utf8');
  const routes = [...router.matchAll(/path: '([^']+)'/g)].map((m) => new RegExp(`^/${m[1].replace(/:\w+\?/g, '[^/]*').replace(/:\w+/g, '[^/]+')}$`));
  it('every page it offers has a title and an address that exists', () => {
    const titles = en as Record<string, string>;
    expect(PAGES.filter(([, , key]) => !titles[key]).map(([, , key]) => key)).toEqual([]);
    expect(PAGES.filter(([to]) => !routes.some((r) => r.test(to) || r.test(`${to}/`))).map(([to]) => to)).toEqual([]);
  });
});
