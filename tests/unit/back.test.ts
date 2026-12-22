import { expect, it } from 'vitest';
import { backTarget, noteTab } from '../../src/app/back';

it('goes back to the tab you came from, and to the parent for inner pages', () => {
  expect(backTarget('/me')).toBe('/me'); // opened by a direct link
  noteTab('/');
  expect(backTarget('/me')).toBe('/');
  expect(backTarget('/train/endgames')).toBe('/train/endgames');
  noteTab('/me?tab=settings');
  expect(backTarget('/me?tab=settings')).toBe('/me?tab=settings');
});
