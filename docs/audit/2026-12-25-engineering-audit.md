# Shatranj engineering audit, 2026-12-25

## Starting point
typecheck, lint, lesson and translation checks and build passed; 960 of 960 tests passed.
Warnings: 14 or more lessons have 3 of the 8 to 12 exercises a finished lesson should have.

## How it fits together
- App (browser): lessons, puzzles, bot play, engine review and analysis run on the device; progress is in IndexedDB.
- `functions/api/*`: sign-in, sync, profile, friends, clubs, leaderboard, rating proxy. All use D1.
- `worker/`: live games and pairing (Durable Objects), reached only through the Pages service binding.
- Outside services: Chess.com and Lichess (from the browser; `/api/rating` as a fallback), Google sign-in.
- If D1 is down: online features fail; offline lessons, puzzles and bot play keep working.

## Fixed (each with a test unless said)
| Severity | Problem | Cause | Fix |
|---|---|---|---|
| High | A deleted account could come back | Another signed-in device uploaded its copy again | A device whose cloud copy vanished signs out |
| High | A finished online game could be lost | A failed database write was never retried | Kept and retried with growing delays |
| High | A move ending a rated game could be lost | A rating write failure aborted the save | Result is saved; rating change skipped and logged |
| Medium | A half-failed deletion could leave the username in old games | Public record was removed first | Removed last |
| Medium | Studying another player's games added their mistakes to yours | The searched name was assumed to be you | Sheru asks first (checked in a browser) |
| Medium | Import could hang | No time limit on downloads | 30 s limit, 3 tries, random spread between tries |
| Medium | Sync could stop for good | History could pass the server's size limit | Oldest puzzle log entries left out of the upload |
| Low | Week leaderboard read every game | No index | `migrations/0015` |
| Low | No basic security headers | No `_headers` file | Added (checked by request, no unit test) |

## Needs a manual step (merging main does NOT do these)
1. Live game server: `cd worker`, then `npx wrangler deploy`.
2. Database index: `npx wrangler d1 execute shatranj-sync --remote --file migrations/0015_games_recent.sql`

## Load test (local copy, 4 cores, 2,000 players, 20,000 games, 10 s per step)
Mixed signed-in reads:
| At once | Req/s | Avg ms | p95 | p99 | Errors |
|---|---|---|---|---|---|
| 10 | 293 | 34 | 51 | 96 | 0 |
| 100 | 423 | 239 | 305 | 358 | 0 |
| 500 | 440 | 1198 | 1477 | 1541 | 0 |
| 1000 | 417 | 2892 | 3715 | 3918 | 0 |

Week leaderboard: about 140 req/s at 50 at once. The index did not change local speed; it reduces rows read.
This measures one local process, **not Cloudflare**. It is no proof of live capacity. Not measured: writes, live games,
CPU and memory use, queue depth. Likely first limit on Cloudflare: the plan's daily database read and request quotas (not checked).

## Checked
93 routes at 360x740 and 1280x800, signed out: no crashes, no sideways overflow. Only errors: Google sign-in refusing localhost.

## Not checked
Signed-in screens in a browser, two-player games, every button on every screen, real phones, offline mode,
initial load speed on a real network. There is no browser end-to-end test suite (`npm run e2e` has no tests).

## Open
- Signing in with a second Google account on one device merges the first person's progress into it.
- Session cookies cannot be revoked for 30 days (sync is now handled; other actions are not).
- No rate limit on `/api/events`, `/api/rating` or creating live games. Set limits in Cloudflare.
- No Content-Security-Policy.
- Imports are not cached or resumed by the app; a second search downloads again.
- Main app file is 1,171 kB (337 kB compressed); Hindi lesson text 752 kB.
- `npm audit`: 4 moderate, all in the build tool chain (not shipped to players). The offered fix is a downgrade, so it was left.
- Code cleanup and dependency removal were not done in this pass.
