import { afterEach, describe, expect, it } from 'vitest';
import { FIRST_DB, allDbs, claim, deviceDb, park, release } from '../../src/progress/owner';

afterEach(() => localStorage.clear());

describe('two accounts on one device', () => {
  it('gives each their own database, and never deletes one', () => {
    expect(claim('aa', deviceDb())).toBe('same'); // the first keeps what was done as a guest
    localStorage.setItem('shatranj-endgames-done', '["x"]');
    expect(claim('bb', deviceDb())).toBe('reload');
    expect(deviceDb()).toBe(`${FIRST_DB}-bb`);
    expect(localStorage.getItem('shatranj-endgames-done')).toBeNull();
    expect(claim('aa', deviceDb())).toBe('reload');
    expect(deviceDb()).toBe(FIRST_DB);
    expect(localStorage.getItem('shatranj-endgames-done')).toBe('["x"]');
    expect(allDbs()).toEqual([FIRST_DB, `${FIRST_DB}-bb`]);
  });
  it('shows none of the account after signing out, and brings it back on signing in', () => {
    claim('aa', deviceDb());
    localStorage.setItem('shatranj-endgames-done', '["x"]');
    const guest = park();
    expect(deviceDb()).toBe(guest);
    expect(deviceDb()).not.toBe(FIRST_DB);
    expect(localStorage.getItem('shatranj-endgames-done')).toBeNull();
    expect(park()).toBeNull();
    expect(claim('aa', deviceDb())).toBe('reload');
    expect(deviceDb()).toBe(FIRST_DB);
    expect(localStorage.getItem('shatranj-endgames-done')).toBe('["x"]');
  });
  it('never hands one account to the next, and lets a new one keep its guest work', () => {
    claim('aa', deviceDb());
    const guest = park()!;
    expect(claim('bb', deviceDb())).toBe('same');
    expect(deviceDb()).toBe(guest);
    expect(park()).not.toBe(guest);
  });
  it('keeps the progress on screen when the account is deleted', () => {
    claim('aa', deviceDb());
    release();
    expect(deviceDb()).toBe(FIRST_DB);
    expect(park()).toBeNull();
  });
  it('reloads a tab that still has the other account open', () => {
    claim('aa', deviceDb());
    claim('bb', deviceDb());
    expect(claim('bb', FIRST_DB)).toBe('reload');
    expect(claim('bb', deviceDb())).toBe('same');
  });
});
