# Shatranj: project rules

Shatranj (शतरंज) is a Duolingo-style chess course for the web (PWA), in English and Hindi.
The full brief is `CLAUDE_CODE_BUILD_PROMPT.md` (written under the working name "ChessPath";
the product is now named Shatranj everywhere (it was briefly Shatranj Shala)). Build one phase at a time (brief section 21).

## Rules (brief section 1)
1. **Ask Shashank before:** creating any online account; deploying anything; installing anything
   globally; adding any paid service; adding a dependency not listed in brief section 4.
2. **Stockfish (GPL-3.0) is allowed in the browser as of 2026-12-11, by Shashank's decision.** It powers bot play and game
   review, runs in a Web Worker from the unmodified files in `public/engine/`, and the project is released under GPL-3.0
   (`LICENSE`). Rules that follow from that: the app's source must be published with a visible source link; do not edit the
   engine files; keep the GPL notice in `LICENSES.md`; do not add code under a licence that is incompatible with GPL-3.0.
   Get a lawyer's check before launch (brief section 22). The old ban stays for the server: no engine in `functions/`.
3. **Every chess move in every lesson must pass `npm run validate`.** Never hand-write a "correct
   move" without the validator confirming it.
4. **Don't copy Chess.com's look**: no green/cream board, its piece set, sounds or move-quality
   symbols; no Chess.com or Lichess logos. Plain text like "Import your rating from Chess.com" is fine.
5. **All user-facing text goes through i18n keys** (`src/i18n/en.json`, `hi.json`). Never hard-code
   English in components.
6. **Mobile first.** Build every screen at 360×740 first, then check at 1280×800.
7. **Store only what is needed.** For a rating import keep the ratings and the date read. Never store
   game history from a rating import. Shashank's decision (2026-12-12, replacing the earlier device-only
   rule): games played online in Shatranj are kept permanently on the server, tied to the player's account.
   A player's username, display name and photo are public to other players. Bot games stay on the device
   only. Games brought in on the Import games page are kept on the device only (2026-12-26), and go with the username. Always keep a way for a player to delete their account and everything stored with it.
8. **After each phase:** run `npm run typecheck`, `npm run lint`, `npm test`, `npm run validate`;
   report results; list what Shashank should check by hand; stop and wait.
9. Use **Windows-friendly commands** (PowerShell, one command per line) in instructions for Shashank.
   Inside npm scripts use cross-platform Node scripts, not bash.
10. If something in the brief is wrong or outdated, say so, propose a fix, and ask. Don't guess silently.

11. **Keep the public update log current.** When a push changes what players see, add an entry at the top of `src/content/updates.ts`
    with its English and Hindi text (see the comment there). Players read it in Me > Settings > What's new.

## Project facts
- Project folder: `D:\SHATRANJ SHALA` (has a space; quote paths in scripts).
- The owner's dashboard is its own site, https://shatranj-admin.pages.dev, built from `admin/` (it shares components and styles with `src/`).
  A push to main does not publish it: run `npm run admin:deploy`, also after changing something in `src/` that it uses.
- Puzzle data lives outside the repo in `D:\shatranj-shala-data\` and is never committed.
- TypeScript is 6.0.x, not 7: typescript-eslint 8 supports only TypeScript < 6.1.
- Feature flags in `src/app/features.ts`: `hearts` stays `false`. `analytics` is `true` only in the sense that the code exists:
  nothing is sent unless the player switches on "anonymous usage counts" (off by default; four event names, no identifiers).
