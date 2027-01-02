// POST /api/session { credential }  -> verifies a Google ID token and sets our own session cookie.
// DELETE /api/session               -> sign out (clears the cookie).
import { cookieHeader, endSession, makeSession, reply, sameOrigin, verifyGoogleIdToken, type AuthEnv } from '../_lib/auth';

interface Ctx {
  request: Request;
  env: AuthEnv;
}

export async function onRequestPost({ request, env }: Ctx): Promise<Response> {
  if (!sameOrigin(request)) return reply({ error: 'origin' }, 403);
  if (!env.SESSION_SECRET || !env.GOOGLE_CLIENT_ID) return reply({ error: 'notConfigured' }, 503);
  const body = (await request.json().catch(() => null)) as { credential?: unknown } | null;
  if (typeof body?.credential !== 'string' || body.credential.length > 4096) return reply({ error: 'invalid' }, 400);
  const sub = await verifyGoogleIdToken(body.credential, env.GOOGLE_CLIENT_ID);
  if (!sub) return reply({ error: 'unauthorized' }, 401);
  return reply({ ok: true }, 200, { 'Set-Cookie': cookieHeader(await makeSession(env.SESSION_SECRET, sub), 60 * 60 * 24 * 30) });
}

export async function onRequestDelete({ request, env }: Ctx): Promise<Response> {
  if (!sameOrigin(request)) return reply({ error: 'origin' }, 403);
  await endSession(request, env.SESSION_SECRET, env.DB).catch(() => undefined); // the cookie is cleared either way
  return reply({ ok: true }, 200, { 'Set-Cookie': cookieHeader('', 0) });
}
