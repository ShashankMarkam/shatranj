// POST /api/google  -> where Google brings an iPhone or iPad back to after signing in: it does not support its pop-up there.
// Checks the token exactly as /api/session does and sets the same cookie, then returns to the page the person came from with
// a note the app reads once (`sh_back`: their first name, or `!` when signing in was refused).
import { SESSION_SECONDS, cookieHeader, firstName, makeSession, verifyGoogleIdToken, type AuthEnv } from '../_lib/auth';

interface Ctx {
  request: Request;
  env: AuthEnv;
}

export async function onRequestPost({ request, env }: Ctx): Promise<Response> {
  const form = await request.formData().catch(() => null);
  const field = (name: string): string => { const v = form?.get(name); return typeof v === 'string' ? v : ''; };
  // The CSRF guard: the form came from Google's own page, or it carries the random value Google also put in a cookie on our site.
  const csrf = field('g_csrf_token');
  const cookies = (request.headers.get('Cookie') ?? '').split(/;\s*/);
  const fromGoogle = request.headers.get('Origin') === 'https://accounts.google.com' || (csrf !== '' && cookies.includes(`g_csrf_token=${csrf}`));
  const credential = field('credential');
  const sub = fromGoogle && env.SESSION_SECRET && env.GOOGLE_CLIENT_ID && credential.length <= 4096 ? await verifyGoogleIdToken(credential, env.GOOGLE_CLIENT_ID) : null;
  const to = field('state');
  const headers = new Headers({ Location: /^\/(?!\/)[\w/-]*$/.test(to) ? to : '/', 'Cache-Control': 'no-store' }); // only ever a page of ours
  headers.append('Set-Cookie', `sh_back=${sub ? encodeURIComponent(firstName(credential)) : '!'}; Secure; SameSite=Lax; Path=/; Max-Age=60`);
  if (sub) headers.append('Set-Cookie', cookieHeader(await makeSession(env.SESSION_SECRET!, sub), SESSION_SECONDS));
  return new Response(null, { status: 303, headers });
}
