import { buildResult, parsePerfs, upstreamUrl } from './parse';
import { RatingError, type RatingResult, type Site } from './types';
import { validateUsername } from './usernames';

const TIMEOUT_MS = 8000;

export interface FetchOptions {
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  now?: () => Date;
  /** Is the browser offline right now? Injected for tests. */
  isOffline?: () => boolean;
}

async function timedFetch(f: typeof fetch, url: string, ms: number): Promise<Response> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), ms);
  try {
    return await f(url, { signal: ctl.signal, headers: { Accept: 'application/json' } });
  } finally {
    clearTimeout(timer);
  }
}

async function readJson(res: Response): Promise<unknown> {
  try {
    return await res.json();
  } catch {
    return undefined;
  }
}

/** Try the site straight from the browser; return null if the proxy should be tried instead. */
async function viaBrowser(
  site: Site, username: string, f: typeof fetch, ms: number, now: Date,
): Promise<RatingResult | null> {
  let res: Response;
  try {
    res = await timedFetch(f, upstreamUrl(site, username), ms);
  } catch {
    return null; // CORS or network failure
  }
  if (res.status === 404) throw new RatingError('notFound');
  if (res.status === 429) throw new RatingError('rateLimited', 60);
  if (res.status >= 500 || !res.ok) return null;
  const parsed = parsePerfs(site, await readJson(res));
  if (!parsed) return null; // not the JSON we expected
  if ('closed' in parsed) throw new RatingError('closed');
  return buildResult(site, username, parsed, 'browser', now);
}

async function viaProxy(site: Site, username: string, f: typeof fetch, ms: number): Promise<RatingResult> {
  let res: Response;
  try {
    res = await timedFetch(f, `/api/rating?site=${site}&user=${encodeURIComponent(username)}`, ms);
  } catch {
    throw new RatingError('offline');
  }
  const body = (await readJson(res)) as Partial<RatingResult> & { error?: string };
  if (res.ok && body && body.site === site && typeof body.username === 'string') {
    return { ...(body as RatingResult), via: 'proxy' };
  }
  if (res.status === 404 || body?.error === 'notFound') throw new RatingError('notFound');
  if (res.status === 410 || body?.error === 'closed') throw new RatingError('closed');
  if (res.status === 429) {
    const wait = Number(res.headers.get('Retry-After'));
    throw new RatingError('rateLimited', Number.isFinite(wait) && wait > 0 ? wait : 60);
  }
  throw new RatingError('unknown');
}

/** Brief 10.2. Throws RatingError; the UI shows a translated message per `code`. */
export async function fetchRating(site: Site, rawUsername: string, opts: FetchOptions = {}): Promise<RatingResult> {
  const v = validateUsername(site, rawUsername);
  if (!v.ok) throw new RatingError('invalid');
  const f = opts.fetchImpl ?? fetch;
  const ms = opts.timeoutMs ?? TIMEOUT_MS;
  const isOffline = opts.isOffline ?? (() => typeof navigator !== 'undefined' && navigator.onLine === false);
  if (isOffline()) throw new RatingError('offline');

  const direct = await viaBrowser(site, v.username, f, ms, (opts.now ?? (() => new Date()))());
  const result = direct ?? (await viaProxy(site, v.username, f, ms));
  if (import.meta.env?.DEV) console.info(`[rating] ${site} read via ${result.via}`);
  return result;
}
