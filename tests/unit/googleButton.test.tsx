import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import i18n from '../../src/i18n';
import { GoogleButton } from '../../src/screens/GoogleButton';

const mocked = vi.hoisted(() => ({ showSignIn: vi.fn(), account: { name: null, signedIn: false, status: 'idle', failed: false } }));
vi.mock('../../src/sync/account', () => ({ accountsEnabled: true, showSignIn: mocked.showSignIn, useAccount: () => mocked.account }));

const browser = (ua: string) => vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(ua);
const show = () => act(async () => { render(<GoogleButton />); });

beforeAll(async () => { await act(() => i18n.changeLanguage('en')); });
beforeEach(() => { mocked.showSignIn.mockReset().mockResolvedValue(undefined); mocked.account.failed = false; });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe('the Google button', () => {
  it('says nothing extra when all is well', async () => {
    browser('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1');
    await show();
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });
  it("points to a real browser from inside another app, and marks the address when copying is refused", async () => {
    browser('Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/130 Mobile Safari/537.36 TwitterAndroid');
    await show();
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Copy address' })); });
    expect(window.getSelection()?.toString()).toBe(window.location.host);
  });
  it('offers another try when Google does not load', async () => {
    mocked.showSignIn.mockRejectedValueOnce(new Error('gis'));
    await show();
    expect(screen.getByRole('alert').textContent).toContain('could not load');
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Try again' })); });
    expect(mocked.showSignIn).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole('alert')).toBeNull();
  });
  it('says so when signing in was refused', async () => {
    mocked.account.failed = true;
    await show();
    expect(screen.getByRole('alert').textContent).toContain('did not work');
  });
});
