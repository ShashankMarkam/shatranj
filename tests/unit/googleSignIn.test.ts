import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../src/app/about', async (original) => ({ ...(await original<object>()), GOOGLE_REDIRECT: true }));

const initialize = vi.fn();
const fresh = async () => { vi.resetModules(); return import('../../src/sync/account'); };

beforeEach(() => {
  vi.stubGlobal('google', { accounts: { id: { initialize, renderButton: vi.fn() } } });
  vi.stubGlobal('fetch', vi.fn(async (url: string) => new Response('{}', { status: url === '/api/session' ? 200 : 401 })));
  vi.spyOn(document.head, 'append').mockImplementation((s) => { (s as HTMLScriptElement).onload?.(new Event('load')); });
});
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); initialize.mockReset(); localStorage.clear(); });

const saved = () => JSON.parse(localStorage.getItem('shatranj-account') ?? 'null') as { name: string } | null;

describe('signing in with Google', () => {
  it('leaves the page on an iPhone and uses the pop-up elsewhere', async () => {
    const ua = vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari/604.1');
    await (await fresh()).showSignIn(document.createElement('div'));
    expect(initialize.mock.lastCall![0]).toMatchObject({ ux_mode: 'redirect', login_uri: `${window.location.origin}/api/google` });
    ua.mockReturnValue('Mozilla/5.0 (Linux; Android 14) Chrome/130 Mobile Safari/537.36');
    await (await fresh()).showSignIn(document.createElement('div'));
    expect(initialize.mock.lastCall![0]).toMatchObject({ ux_mode: 'popup' });
  });
  it('keeps a name that is not written in English letters', async () => {
    await (await fresh()).showSignIn(document.createElement('div'));
    const body = btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify({ given_name: 'शशांक' }))));
    await (initialize.mock.lastCall![0] as { callback(r: object): Promise<void> }).callback({ credential: `x.${body}.y` });
    expect(saved()).toMatchObject({ name: 'शशांक' });
  });
  it('reads the note left on the way back once', async () => {
    document.cookie = `sh_back=${encodeURIComponent('आशा')}; Path=/`;
    (await fresh()).startAutoSync();
    await vi.waitFor(() => expect(saved()).toMatchObject({ name: 'आशा' }));
    expect(document.cookie).not.toContain('sh_back');
    localStorage.clear();
    document.cookie = 'sh_back=!; Path=/';
    (await fresh()).startAutoSync();
    expect(document.cookie).not.toContain('sh_back');
    expect(saved()).toBeNull();
  });
});
