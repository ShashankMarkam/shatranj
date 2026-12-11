import type { Site } from './types';

// Limits are assumptions (brief 10.2): reject obviously bad input only.
const RULES: Record<Site, RegExp> = {
  chesscom: /^[A-Za-z0-9_-]{3,25}$/,
  lichess: /^[A-Za-z0-9_-]{2,30}$/,
};

/** Trim, check, and lower-case (both sites treat usernames case-insensitively). */
export function validateUsername(site: Site, raw: string): { ok: true; username: string } | { ok: false } {
  const name = raw.trim();
  return RULES[site].test(name) ? { ok: true, username: name.toLowerCase() } : { ok: false };
}
