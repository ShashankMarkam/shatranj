import { expect, it, vi } from 'vitest';

let row: { onboarded: boolean } | undefined;
const grant = vi.fn(async () => [] as string[]);
vi.mock('../../src/progress/db', () => ({ db: { settings: { get: async () => row, put: async (v: { onboarded: boolean }) => { row = v; } } } }));
vi.mock('../../src/stamps/award', () => ({ grantEventStamp: grant }));
vi.mock('../../src/i18n', () => ({ default: { changeLanguage: async () => {} }, loadLanguage: async () => {} }));

it('gives the language stamp only after setup is finished', async () => {
  const { setLanguage } = await import('../../src/app/language');
  await setLanguage('hi');
  expect(grant).not.toHaveBeenCalled();
  row = { onboarded: true };
  await setLanguage('hi');
  expect(grant).toHaveBeenCalledWith('hindi');
});
