// GET /api/avatar/<username> -> that player's photo as an image. Public by design (the photo is part of the public profile).
import type { AuthEnv } from '../../_lib/auth';

export async function onRequestGet({ env, params }: { env: AuthEnv; params: { username?: string | string[] } }): Promise<Response> {
  const name = String(([] as string[]).concat(params.username ?? [])[0] ?? '').toLowerCase();
  if (!/^[a-z0-9_]{3,20}$/.test(name)) return new Response('not found', { status: 404 });
  const row = await env.DB.prepare('SELECT avatar FROM players WHERE username = ?').bind(name).first<{ avatar: string }>();
  const m = row?.avatar.match(/^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/);
  if (!m) return new Response('not found', { status: 404 });
  let bytes: Uint8Array<ArrayBuffer>;
  try {
    bytes = Uint8Array.from(atob(m[1]), (c) => c.charCodeAt(0));
  } catch {
    return new Response('not found', { status: 404 }); // a damaged photo shows the usual picture instead
  }
  return new Response(bytes, { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=300', 'X-Content-Type-Options': 'nosniff' } });
}
