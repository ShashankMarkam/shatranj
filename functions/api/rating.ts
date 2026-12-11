// Cloudflare Pages Function: GET /api/rating?site=chesscom|lichess&user=<name>
// A narrow fallback for when the browser cannot reach the site directly (brief 10.3).
// Not an open proxy: it validates input, builds the upstream URL itself, and returns only
// our normalised RatingResult, never the upstream body.
import { buildResult, parsePerfs, upstreamUrl } from '../../src/rating/parse';
import type { RatingResult, Site } from '../../src/rating/types';
import { validateUsername } from '../../src/rating/usernames';

interface Env {
  /** Set in the Cloudflare dashboard; never hard-coded. Used only in the User-Agent. */
  CONTACT_EMAIL?: string;
}

interface Ctx {
  request: Request;
  env: Env;
  waitUntil?: (p: Promise<unknown>) => void;
}

const CACHE_SECONDS = 3600;

function json(body: unknown, status = 200, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    // no-store keeps the browser and the service worker from caching it
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...extra },
  });
}

function workerCache(): Cache | undefined {
  const c = (globalThis as unknown as { caches?: { default?: Cache } }).caches;
  return c?.default;
}

export async function onRequestGet({ request, env, waitUntil }: Ctx): Promise<Response> {
  const url = new URL(request.url);
  const site = url.searchParams.get('site');
  if (site !== 'chesscom' && site !== 'lichess') return json({ error: 'invalid' }, 400);
  const v = validateUsername(site as Site, url.searchParams.get('user') ?? '');
  if (!v.ok) return json({ error: 'invalid' }, 400);

  const cache = workerCache();
  const cacheKey = new Request(`https://rating.cache.invalid/${site}/${v.username}`);
  const hit = await cache?.match(cacheKey);
  if (hit) return json(await hit.json());

  const contact = env.CONTACT_EMAIL ? ` (contact: ${env.CONTACT_EMAIL})` : '';
  let upstream: Response;
  try {
    // exactly one upstream request per call
    upstream = await fetch(upstreamUrl(site, v.username), {
      headers: { 'User-Agent': `ShatranjShala/0.1${contact}`, Accept: 'application/json' },
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    return json({ error: 'unknown' }, 502);
  }
  if (upstream.status === 404) return json({ error: 'notFound' }, 404);
  if (upstream.status === 429) return json({ error: 'rateLimited' }, 429, { 'Retry-After': '60' });
  if (!upstream.ok) return json({ error: 'unknown' }, 502);

  let parsed;
  try {
    parsed = parsePerfs(site, await upstream.json());
  } catch {
    return json({ error: 'unknown' }, 502);
  }
  if (!parsed) return json({ error: 'unknown' }, 502);
  if ('closed' in parsed) return json({ error: 'closed' }, 410);

  const result: RatingResult = buildResult(site, v.username, parsed, 'proxy');
  if (cache) {
    const stored = new Response(JSON.stringify(result), {
      headers: { 'Content-Type': 'application/json', 'Cache-Control': `max-age=${CACHE_SECONDS}` },
    });
    const put = cache.put(cacheKey, stored);
    if (waitUntil) waitUntil(put);
    else await put;
  }
  return json(result);
}
