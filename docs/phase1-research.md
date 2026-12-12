# Phase 1 research: Chess.com and Lichess

Read on 2026-12-12. Chess.com was read in a logged-in Chrome, read only. Lichess was read signed out. This file describes structure and behaviour only: no screenshots, usernames, ratings, games or other account details are kept (CLAUDE.md rule 4).

Screen sizes: Lichess was viewed at 1280, 768 and 375 wide. Chess.com could only be viewed at desktop width (the Chrome window would not shrink), so its small-screen behaviour is not recorded here.

## Installable and offline
- **Chess.com:** has a manifest (standalone, 192/144/512 icons) and a service worker. Dark brown theme colour.
- **Lichess:** has a manifest (standalone, 7 icon sizes up to 1024) and no service worker, so it installs but does not work offline.
- **Shatranj now:** manifest with 192, 512 and maskable icons, plus an Apple touch icon. A service worker saves the app, Stockfish, the openings and the fonts on the first visit, so deep links such as /train/openings open with no network (tested with the server stopped). Puzzle themes are saved the first time you open them. A new version waits until the app is next opened, so an update never reloads a game. An Install button in Me uses the browser's own install dialog where there is one. A note shows when the phone is offline.

## Puzzle rating and streak
- **Chess.com:** the rating sits above a progress bar toward the next level; a flame shows the current streak; Hint button, timer and a settings gear live in the same panel. Settings offer "Always show rating", "Classic mode" (rating only, no points), and difficulty (Standard, Hard, Extra hard, Random).
- **Lichess:** the puzzle's rating is hidden until you finish. Afterwards the change in your rating is shown. "Jump to next puzzle immediately" is a toggle. Signed out, the rating shows as hidden.
- **Shatranj now:** your rating (Elo, starts from your placement level, moves faster for the first 30 puzzles) and a ten dot result bar with a streak count sit above the board. The puzzle's own rating appears only after you answer, together with your rating change. The rating is stored in the puzzle log and so syncs with your account.

## Board themes and sounds
- **Chess.com:** a Board and Pieces page with tabs for boards, pieces, background and presets, a live preview, and a Save button. Sound themes are a plain list in the same page.
- **Lichess:** a gear menu on every page opens Sound, Theme, Board and Piece set. Board has 2D or 3D, brightness, contrast and hue sliders and a grid of swatches. Changes apply at once, with no Save.
- **Shatranj now:** a Board and sound page with a live board you can move on (sticky, so it stays in view while you scroll the settings). Seven colour themes (none green), three sound styles made with Web Audio so no sound files are shipped. Changes apply at once. A sound plays for every single legal move: yours, the bot's and a puzzle reply.

## Move settings
- **Chess.com:** move method (drag or click, click squares, drag pieces, drag plus click), show legal moves, coordinates inside or outside the board, highlight last move, always promote to queen (hold Alt to undo), confirm move, confirm resign, premoves, castling method.
- **Lichess:** the same ideas in Preferences (move input, premove, auto-queen, show legal moves, confirm resign). Signed out, only the gear menu is open.
- **Shatranj now:** move method (drag or tap, tap, drag), show legal moves, coordinates, highlight last move, always promote to queen. Left out: premove (needs live games), confirm move, castling method.

## Game history
- **Chess.com:** a Game History page with tabs (All, Favorites, Live, Daily, Bot, Coach), sort and filter by date, a grid or list toggle, search, bulk select, download and per-game Review. Each row shows a board thumbnail, time control, both players with ratings and rating change, result, opening name, move count and how the game ended.
- **Lichess:** each profile has a games tab with filter chips (all, rated, wins, losses, draws and more) and a count on each.
- **Shatranj now:** Play, then Game history. Filter chips with counts (All, Won, Lost, Drawn), a thumbnail of the final position, the bot, colour, moves, time control and date, a Review button and a delete button, and Delete all. Kept on this device only, the last 100 games, never uploaded or synced (CLAUDE.md rule 7, 2026-12-12). The Privacy page says so.

## Not done in Phase 1
- Hardening pass (accessibility audit, speed on cheap phones) and the 20 player test release.
- Premove, confirm move, castling method.
- Sounds in lessons and on the opening trainer.
- Saving every puzzle theme for offline use (only the ones you have opened).
- Piece sets: only Shatranj's own set exists.
