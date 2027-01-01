# Shatranj overhaul — staging handoff

This is the implementation branch, not a production release. The original main branch is not changed or deployed by the overhaul.

## Changes and intent

- Learning-first Home ordering, prominent game-mistake and due-review links, latest-game review, immediate post-game review button, report-first skills page, profile import entry, combined week and training plan, consolidated streak statistics, swipeable history filters.
- First-use, dismissible and reopenable teaching tips on the learning, puzzle, report, analysis, settings, bot and review surfaces. Preserve the original hand-drawn art; cool-blue decorative background wash separate from semantic marigold; more compact mobile/tablet header and branded reduced-motion matchmaking indicator.
- Fresh practice excludes attempted puzzle IDs and duplicate position/solution keys. Deliberate missed-puzzle reviews are labelled, remain unrated, and don't earn repeat XP. Assistance and reveals are differentiated from mistakes. Delayed review cards can restore synced missed positions.
- Daily assignments persist locally. Onboarding time feeds the coach budget; a skipped ten-puzzle placement is provisional; the last response and actual fallback level affect the staircase result. Exact lesson, drill and master-game completion is used where available. Repeated lesson XP is capped.
- Matchmaking serialization, search tokens, targeted invites, safe timeout draws for bare kings, no automatic fair-play penalty for ordinary flagging, durable rating ledger and retries, stale account revocation checks and anonymized history. Stronger sync revision checks, review-card transfer and per-device activity totals.
- Engine deadlines, import abort/retry and duplicate handling, stable game review URLs for history, game-specific coach scans, capped memory/cache for downloaded data.

## Verification and release requirements

Run `npm ci`, `npm run typecheck`, `npm run lint`, `npm test`, `npm run validate`, `npm run build`. Run the real `npm run e2e` suite on a workstation with working Chromium and a staging D1/Worker, including phone, tablet and desktop. Test the actual reported Home-review and helper failure with an affected player record. Browser rendering could not be verified in the implementation environment (Chromium executable missing).

Before any deployment:
1. Back up staging D1 / verify restoration. Apply migrations 0016 and 0017 to **staging only**; execute the rating settlement and account deletion tests. Both migration and updated Worker/API are required together.
2. Use multiple real test accounts and devices to exercise duplicate seeking, cancel-vs-match, invites, timeouts, rematch, interrupted storage/rating writes, revocation/deletion, fresh sign-in and concurrent sync. Never test deletion against real users.
3. Validate rating and XP semantics with seeded chess cases and audit current leaderboard and historical game compatibility. Existing old settlement markers are intentionally not re-rated.
4. Test imports with the real public APIs, interrupted downloads, accounts with very long history, permission/network errors and recovery; avoid stressing third-party services.
5. Compare responsive screenshots for the brand, top bar, settings, onboarding, profile and all boards in both themes, keyboard, large text and reduced motion. Test every button/touch gesture.
6. Confirm actual learning using delayed recall, unseen puzzles, independent game transfer and comparable time-control rating trends with sample sizes. The release does not guarantee an Elo improvement.

## Remaining audit scope / limitations

This branch is a substantial first implementation pass, not closure of all 47 original findings plus 23 owner requirements. Full lesson/curriculum pedagogy and exercise content, in-depth per-bot strength/personality calibration, new hand-drawn art inventory, complete per-control interactive tours, entire navigation/analysis redesign, account/admin/abuse hardening, opening-repertoire deletion tombstones, retention analytics and comprehensive real-device/multiplayer/offline/accessibility testing remain open. Mixed-version sync clients and the 3,000-entry cloud puzzle-log cap can limit cross-device deduplication; local history remains authoritative. Existing legacy scan/lesson records may not have all new metadata. The exact owner-reported failures have not been reproduced with their existing data. Review the branch and run staging acceptance gates before merging.
