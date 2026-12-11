import { describe, expect, it, vi } from 'vitest';
import { chooseRating, mapRatingToLevel } from '../../src/rating/mapRatingToLevel';
import { parsePerfs, upstreamUrl } from '../../src/rating/parse';
import { fetchRating } from '../../src/rating/fetchRating';
import { RatingError } from '../../src/rating/types';
import { validateUsername } from '../../src/rating/usernames';

describe('mapRatingToLevel: every band edge from brief 10.4', () => {
  const chesscom: [number, number][] = [[0, 1], [399, 1], [400, 2], [599, 2], [600, 3], [799, 3], [800, 4], [999, 4],
    [1000, 5], [1199, 5], [1200, 6], [1399, 6], [1400, 7], [1599, 7], [1600, 8], [1799, 8], [1800, 9], [1999, 9], [2000, 10], [3000, 10]];
  const lichess: [number, number][] = [[799, 1], [800, 2], [979, 2], [980, 3], [1164, 3], [1165, 4], [1351, 4], [1352, 5],
    [1517, 5], [1518, 6], [1658, 6], [1659, 7], [1792, 7], [1793, 8], [1937, 8], [1938, 9], [2099, 9], [2100, 10]];
  it.each(chesscom)('Chess.com %i -> level %i', (r, l) => expect(mapRatingToLevel('chesscom', r)).toBe(l));
  it.each(lichess)('Lichess %i -> level %i', (r, l) => expect(mapRatingToLevel('lichess', r)).toBe(l));
});

describe('chooseRating', () => {
  const settled = { rating: 1100, games: 50, provisional: false };
  it('prefers a settled rapid rating', () => {
    expect(chooseRating({ site: 'chesscom', rapid: settled, blitz: { rating: 900, games: 99, provisional: false } }))
      .toEqual({ used: 'rapid', rating: 1100, fromBlitz: false, level: 5 });
  });
  it('skips rapid under 20 games or provisional, and falls back to blitz', () => {
    const r = chooseRating({ site: 'lichess', rapid: { rating: 1500, games: 19, provisional: false }, blitz: { rating: 1000, games: 20, provisional: true } });
    expect(r).toMatchObject({ used: 'blitz', fromBlitz: true, level: 3 });
    expect(chooseRating({ site: 'lichess', rapid: { ...settled, provisional: true }, blitz: { rating: 1000, games: 25, provisional: false } })?.used).toBe('blitz');
  });
  it('returns null when nothing is usable', () => {
    expect(chooseRating({ site: 'chesscom', rapid: { rating: 800, games: 5, provisional: true }, blitz: { rating: 700, games: 19, provisional: true } })).toBeNull();
    expect(chooseRating({ site: 'chesscom' })).toBeNull();
  });
});

describe('validateUsername', () => {
  it('accepts normal names and lower-cases them', () => {
    expect(validateUsername('chesscom', ' HiKaRu ')).toEqual({ ok: true, username: 'hikaru' });
    expect(validateUsername('lichess', 'ab')).toEqual({ ok: true, username: 'ab' });
  });
  it('rejects bad input', () => {
    for (const bad of ['', 'ab', 'a'.repeat(26), 'has space', 'semi;colon', '../x', 'é-name']) {
      expect(validateUsername('chesscom', bad).ok, bad).toBe(false);
    }
    expect(validateUsername('lichess', 'a'.repeat(31)).ok).toBe(false);
    expect(validateUsername('lichess', 'a').ok).toBe(false);
  });
});

describe('parsePerfs', () => {
  it('reads Chess.com rapid and blitz; games = wins + losses + draws; provisional under 20', () => {
    const p = parsePerfs('chesscom', {
      chess_rapid: { last: { rating: 812, rd: 50 }, record: { win: 10, loss: 8, draw: 2 } },
      chess_blitz: { last: { rating: 700 }, record: { win: 3, loss: 4, draw: 0 } },
    });
    expect(p).toEqual({ rapid: { rating: 812, games: 20, provisional: false }, blitz: { rating: 700, games: 7, provisional: true } });
  });
  it('reads Lichess perfs and the prov flag', () => {
    expect(parsePerfs('lichess', { perfs: { rapid: { rating: 1500, games: 60, prov: true }, blitz: { rating: 1400, games: 5 } } }))
      .toEqual({ rapid: { rating: 1500, games: 60, provisional: true }, blitz: { rating: 1400, games: 5, provisional: false } });
  });
  it('flags a closed Lichess account and rejects unexpected shapes', () => {
    expect(parsePerfs('lichess', { disabled: true })).toEqual({ closed: true });
    expect(parsePerfs('lichess', { nope: 1 })).toBeNull();
    expect(parsePerfs('chesscom', 'x')).toBeNull();
    expect(parsePerfs('chesscom', {})).toEqual({ rapid: undefined, blitz: undefined });
  });
  it('builds the upstream URLs itself, lower-cased and encoded', () => {
    expect(upstreamUrl('chesscom', 'HiKaRu')).toBe('https://api.chess.com/pub/player/hikaru/stats');
    expect(upstreamUrl('lichess', 'a b')).toBe('https://lichess.org/api/user/a%20b');
  });
});

const ok = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...headers } });
const chesscomBody = { chess_rapid: { last: { rating: 750 }, record: { win: 20, loss: 10, draw: 5 } } };
const now = () => new Date('2026-12-11T10:00:00Z');
const opts = (f: typeof fetch) => ({ fetchImpl: f, now, isOffline: () => false });

describe('fetchRating', () => {
  it('uses the browser path first', async () => {
    const f = vi.fn().mockResolvedValue(ok(chesscomBody));
    const r = await fetchRating('chesscom', 'Hikaru', opts(f));
    expect(r).toMatchObject({ site: 'chesscom', username: 'hikaru', via: 'browser', fetchedAt: '2026-12-11T10:00:00.000Z', rapid: { rating: 750, games: 35, provisional: false } });
    expect(f).toHaveBeenCalledTimes(1);
    expect(f.mock.calls[0][0]).toBe('https://api.chess.com/pub/player/hikaru/stats');
  });

  it('falls back to the proxy on a network/CORS failure, a 5xx, or a non-JSON body', async () => {
    const proxy = { site: 'lichess', username: 'x1', rapid: { rating: 1200, games: 40, provisional: false }, fetchedAt: 'z', via: 'proxy' };
    for (const first of [() => Promise.reject(new TypeError('cors')), () => Promise.resolve(new Response('', { status: 503 })), () => Promise.resolve(new Response('<html>', { status: 200 }))]) {
      const f = vi.fn().mockImplementationOnce(first).mockResolvedValueOnce(ok(proxy));
      const r = await fetchRating('lichess', 'x1', opts(f));
      expect(r.via).toBe('proxy');
      expect(f.mock.calls[1][0]).toBe('/api/rating?site=lichess&user=x1');
    }
  });

  it('does not fall back on a definite answer: 404, 429, closed account', async () => {
    const f404 = vi.fn().mockResolvedValue(new Response('', { status: 404 }));
    await expect(fetchRating('chesscom', 'nobody1', opts(f404))).rejects.toMatchObject({ code: 'notFound' });
    expect(f404).toHaveBeenCalledTimes(1);
    const f429 = vi.fn().mockResolvedValue(new Response('', { status: 429 }));
    await expect(fetchRating('lichess', 'busy1', opts(f429))).rejects.toMatchObject({ code: 'rateLimited', retryAfter: 60 });
    const fClosed = vi.fn().mockResolvedValue(ok({ disabled: true }));
    await expect(fetchRating('lichess', 'gone1', opts(fClosed))).rejects.toMatchObject({ code: 'closed' });
  });

  it('maps proxy errors, and reports offline when the proxy is unreachable', async () => {
    const bad = (status: number, body: unknown, h: Record<string, string> = {}) =>
      vi.fn().mockRejectedValueOnce(new TypeError('cors')).mockResolvedValueOnce(ok(body, status, h));
    await expect(fetchRating('lichess', 'x1', opts(bad(404, { error: 'notFound' })))).rejects.toMatchObject({ code: 'notFound' });
    await expect(fetchRating('lichess', 'x1', opts(bad(410, { error: 'closed' })))).rejects.toMatchObject({ code: 'closed' });
    await expect(fetchRating('lichess', 'x1', opts(bad(429, { error: 'rateLimited' }, { 'Retry-After': '45' })))).rejects.toMatchObject({ code: 'rateLimited', retryAfter: 45 });
    await expect(fetchRating('lichess', 'x1', opts(bad(502, { error: 'unknown' })))).rejects.toMatchObject({ code: 'unknown' });
    const down = vi.fn().mockRejectedValue(new TypeError('network'));
    await expect(fetchRating('lichess', 'x1', opts(down))).rejects.toMatchObject({ code: 'offline' });
  });

  it('rejects invalid names without any request, and reports offline up front', async () => {
    const f = vi.fn();
    await expect(fetchRating('chesscom', 'a', opts(f))).rejects.toBeInstanceOf(RatingError);
    await expect(fetchRating('chesscom', 'okname', { fetchImpl: f, isOffline: () => true })).rejects.toMatchObject({ code: 'offline' });
    expect(f).not.toHaveBeenCalled();
  });
});
