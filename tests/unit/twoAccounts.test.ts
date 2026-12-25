import { afterEach, describe, expect, it } from 'vitest';
import { FIRST_DB, allDbs, claim, deviceDb } from '../../src/progress/owner';

afterEach(() => localStorage.clear());

describe('two accounts on one device', () => {
  it('gives each their own database, and never deletes one', () => {
    expect(claim('aa', deviceDb())).toBe(false); // the first keeps what was done as a guest
    localStorage.setItem('shatranj-endgames-done', '["x"]');
    expect(claim('bb', deviceDb())).toBe(true);
    expect(deviceDb()).toBe(`${FIRST_DB}-bb`);
    expect(localStorage.getItem('shatranj-endgames-done')).toBeNull();
    expect(claim('aa', deviceDb())).toBe(true);
    expect(deviceDb()).toBe(FIRST_DB);
    expect(localStorage.getItem('shatranj-endgames-done')).toBe('["x"]');
    expect(allDbs()).toEqual([FIRST_DB, `${FIRST_DB}-bb`]);
  });
  it('reloads a tab that still has the other account open', () => {
    claim('aa', deviceDb());
    claim('bb', deviceDb());
    expect(claim('bb', FIRST_DB)).toBe(true);
    expect(claim('bb', deviceDb())).toBe(false);
  });
});
