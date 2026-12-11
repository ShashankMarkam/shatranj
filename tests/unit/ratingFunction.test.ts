import { afterEach, describe, expect, it, vi } from 'vitest';
import { onRequestGet } from '../../functions/api/rating';

const call = (qs: string, env: { CONTACT_EMAIL?: string } = {}) =>
  onRequestGet({ request: new Request(`https://example.test/api/rating?${qs}`), env });
const chesscom = { chess_rapid: { last: { rating: 900 }, record: { win: 15, loss: 10, draw: 5 } }, secret: 'do-not-leak', username: 'X' };

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('/api/rating', () => {
  it('rejects unknown sites and bad usernames without any upstream request', async () => {
    const f = vi.fn();
    vi.stubGlobal('fetch', f);
    for (const qs of ['', 'site=evil&user=abcd', 'site=chesscom', 'site=chesscom&user=ab', 'site=lichess&user=../etc', 'site=lichess&user=a%20b']) {
      expect((await call(qs)).status, qs).toBe(400);
    }
    expect(f).not.toHaveBeenCalled();
  });

  it('makes exactly one upstream request to a URL it builds itself, and returns only the normalised result', async () => {
    const f = vi.fn().mockResolvedValue(new Response(JSON.stringify(chesscom), { status: 200 }));
    vi.stubGlobal('fetch', f);
    const res = await call('site=chesscom&user=HiKaRu', { CONTACT_EMAIL: 'owner@example.test' });
    expect(f).toHaveBeenCalledTimes(1);
    expect(f.mock.calls[0][0]).toBe('https://api.chess.com/pub/player/hikaru/stats');
    expect(f.mock.calls[0][1].headers['User-Agent']).toBe('ShatranjShala/0.1 (contact: owner@example.test)');
    const text = await res.text();
    expect(text).not.toContain('do-not-leak');
    expect(JSON.parse(text)).toMatchObject({ site: 'chesscom', username: 'hikaru', via: 'proxy', rapid: { rating: 900, games: 30, provisional: false } });
    expect(res.headers.get('Cache-Control')).toBe('no-store');
  });

  it('has no hard-coded contact: without the env var the User-Agent carries none', async () => {
    const f = vi.fn().mockResolvedValue(new Response(JSON.stringify(chesscom)));
    vi.stubGlobal('fetch', f);
    await call('site=chesscom&user=hikaru');
    expect(f.mock.calls[0][1].headers['User-Agent']).toBe('ShatranjShala/0.1');
  });

  it('maps upstream 404, 429 (with Retry-After: 60), closed accounts and failures', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status: 404 })));
    expect((await call('site=lichess&user=nobody1')).status).toBe(404);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status: 429 })));
    const r429 = await call('site=lichess&user=busy1');
    expect(r429.status).toBe(429);
    expect(r429.headers.get('Retry-After')).toBe('60');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ disabled: true }))));
    expect((await call('site=lichess&user=gone1')).status).toBe(410);
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('boom')));
    expect((await call('site=lichess&user=down1')).status).toBe(502);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('not json')));
    expect((await call('site=lichess&user=junk1')).status).toBe(502);
  });

  it('caches successful results and serves repeats without a second upstream request', async () => {
    const store = new Map<string, Response>();
    vi.stubGlobal('caches', {
      default: {
        match: async (k: Request) => store.get(k.url)?.clone(),
        put: async (k: Request, v: Response) => { store.set(k.url, v); },
      },
    });
    const f = vi.fn().mockResolvedValue(new Response(JSON.stringify(chesscom)));
    vi.stubGlobal('fetch', f);
    await call('site=chesscom&user=hikaru');
    const again = await call('site=chesscom&user=HIKARU');
    expect(f).toHaveBeenCalledTimes(1);
    expect(again.status).toBe(200);
    expect(again.headers.get('Cache-Control')).toBe('no-store');
  });
});
