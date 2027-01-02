import { readFileSync, readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { D1Like } from '../../functions/_lib/auth';
import { onRequestPost } from '../../functions/api/events';
import { track } from '../../src/analytics/track';

// no IndexedDB in these tests, so the saved choice is a stand-in the test flips
const saved = vi.hoisted(() => ({ optIn: false }));
vi.mock('../../src/progress/db', () => ({ db: { settings: { get: async () => ({ analyticsOptIn: saved.optIn }) } } }));

const origin = 'https://x.test';
function world() {
  const raw = new DatabaseSync(':memory:');
  for (const f of readdirSync('migrations').sort()) raw.exec(readFileSync(`migrations/${f}`, 'utf8'));
  const DB: D1Like = {
    prepare: (sql: string) => ({
      bind: (...v: unknown[]) => {
        const a = v as (string | number | null)[];
        return { first: async <T,>() => (raw.prepare(sql).get(...a) ?? null) as T | null, all: async <T,>() => ({ results: raw.prepare(sql).all(...a) as T[] }), run: async () => { raw.prepare(sql).run(...a); return {}; } };
      },
    }),
  } as unknown as D1Like;
  const post = (body: unknown, from: string | null = origin) =>
    onRequestPost({ request: { url: `${origin}/api/events`, method: 'POST', headers: { get: (k: string) => (k.toLowerCase() === 'origin' ? from : null) }, json: async () => body } as unknown as Request, env: { DB } });
  return { raw, post };
}

describe('POST /api/events', () => {
  it('counts known events and adds up the same day', async () => {
    const { raw, post } = world();
    expect((await post({ name: 'app_open' })).status).toBe(200);
    await post({ name: 'app_open' });
    await post({ name: 'lesson_done', key: 'L1-U02-03' });
    const rows = raw.prepare('SELECT name, key, n FROM events_daily ORDER BY name').all() as { name: string; key: string; n: number }[];
    expect(rows).toEqual([{ name: 'app_open', key: '', n: 2 }, { name: 'lesson_done', key: 'L1-U02-03', n: 1 }]);
  });
  it('refuses anything else, so no text or identifier can be stored', async () => {
    const { raw, post } = world();
    for (const body of [{ name: 'login', key: '' }, { name: 'lesson_done', key: 'my name is Asha' }, { name: 'app_open', key: 'abc' }, { name: 'game_done', key: 'x' }, {}, null]) {
      expect((await post(body)).status).toBe(400);
    }
    expect((await post({ name: 'app_open' }, 'https://evil.test')).status).toBe(403);
    expect((raw.prepare('SELECT COUNT(*) AS n FROM events_daily').get() as { n: number }).n).toBe(0);
  });
  it('has no column that could identify a person', () => {
    const { raw } = world();
    const cols = (raw.prepare("SELECT name FROM pragma_table_info('events_daily')").all() as { name: string }[]).map((c) => c.name);
    expect(cols).toEqual(['day', 'name', 'key', 'n']);
  });
});

describe('track', () => {
  beforeEach(() => { saved.optIn = false; vi.stubGlobal('fetch', vi.fn(async () => new Response('{}'))); });
  afterEach(() => vi.unstubAllGlobals());
  it('sends nothing until the player opts in, then sends only the name and key', async () => {
    await track('app_open');
    expect(fetch).not.toHaveBeenCalled();
    saved.optIn = true;
    await track('lesson_done', 'L1-U01-01');
    expect(fetch).toHaveBeenCalledTimes(1);
    const [url, init] = vi.mocked(fetch).mock.calls[0];
    expect(url).toBe('/api/events');
    expect(JSON.parse(String(init?.body))).toEqual({ name: 'lesson_done', key: 'L1-U01-01' });
    expect(Object.keys(init ?? {}).sort()).toEqual(['body', 'credentials', 'headers', 'keepalive', 'method']);
    expect(init?.credentials).toBe('omit'); // not even the sign-in cookie
  });
  it('never throws when the network fails', async () => {
    saved.optIn = true;
    vi.mocked(fetch).mockRejectedValueOnce(new Error('offline'));
    await expect(track('app_open')).resolves.toBeUndefined();
  });
});
