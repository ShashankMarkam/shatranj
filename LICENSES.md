# Third-party notices and asset licences

Completed in Phase 5; this list grows as assets are added.

## Assets
- **Chess pieces**: the piece set bundled with `react-chessboard` (MIT, Ryan Gregory). The package states an MIT licence for the library only; the artwork's own licence is **not confirmed** (the paths resemble the cburnett set, which is CC BY-SA 3.0 / GPL). Must be confirmed or replaced before launch (brief line 743).
- **Logo** (`public/icons/logo.svg`): original artwork made for Shatranj.
- **Fonts**: Baloo 2 and Mukta, self-hosted in `public/fonts/` (downloaded from Google Fonts), SIL Open Font License 1.1.

- **Opening names, ECO codes and moves**: the Lichess `chess-openings` dataset (https://github.com/lichess-org/chess-openings), CC0 / public domain. Processed by `scripts/build-openings.mjs` into `public/openings/openings.json`; every line is replayed with chess.js at build time. The short "idea" notes for 36 openings are original text.

- **Master games** (`public/library/v1/`, `src/content/greats/games.json`): moves, names, dates and results of past games, from PGN Mentor (https://www.pgnmentor.com, offered as completely free; no licence is stated, and only the facts of each game are kept, no notes) and the Lichess broadcast of the 2026 world championship. Processed by `scripts/build-library.mjs` and `scripts/build-greats.mjs`; every move is replayed with chess.js. The stories are original text; accounts by players are retold in our words with a link to the source. Capablanca's own notes come from *Chess Fundamentals* (1921, public domain, https://www.gutenberg.org/ebooks/33870).
- **Lichess endgame tablebase** (Syzygy tables by Ronald de Man and Bojun Guo): looked up live at https://tablebase.lichess.ovh while a drill has seven men or fewer on the board; nothing from it is shipped.
- **Lichess masters database**: looked up live at https://explorer.lichess.ovh/masters when a player opens "Other games from here"; nothing from it is shipped.

- **Player photos** (`public/library/people-v1/faces/`): from Wikimedia Commons, matched to each player through Wikidata, cropped to the face and made small. Public domain, CC0, CC BY or CC BY-SA; `faces/credits.json` names the photographer, licence and page of every one, and the app lists them under Credits and licences. The crops of CC BY-SA photos are shared under the same licence.
- **Flags** (`public/library/people-v1/flags/`): from Wikimedia Commons, public domain.

Line icons on buttons (`src/ui/Ico.tsx`): Lucide, ISC licence, © Lucide Contributors, https://lucide.dev/license

## Chess engine
- **Stockfish 19 Lite (single-thread WASM)**: `public/engine/stockfish.js` and `stockfish.wasm`, unmodified builds from the npm package `stockfish` 19.0.2 (https://github.com/nmrugg/stockfish.js, a port of Stockfish, https://stockfishchess.org). Licence: **GPL-3.0**, text in `public/engine/COPYING.txt`. Corresponding source: the repositories above.
- **Maia 1100, 1500 and 1900 networks**: `public/engine/maia-1100.pb.gz`, `maia-1500.pb.gz`, `maia-1900.pb.gz`, unmodified, from https://github.com/CSSLab/maia-chess (release v1.0). Made by the Maia Chess project (CSSLab, University of Toronto; McIlroy-Young et al., KDD 2020), trained on Lichess games. Licence: **GPL-3.0**. `src/engine/maia/` reads them and runs them as plain TypeScript. Its move and policy tables (`tables.ts`) are copied as numbers from Leela Chess Zero (https://github.com/LeelaChessZero/lc0, GPL-3.0), and the input planes, batch-norm folding and weight decoding follow lc0's `encoder.cc`, `network_legacy.cc` and `weights_adapter.cc`.
- Because Stockfish runs in every visitor's browser, **this whole project is released under GPL-3.0** (`LICENSE`) and its source must be published with a link in the app. **Before launch:** publish the repository and set `SOURCE_URL` in `src/app/about.ts`; get a lawyer's check.

## Runtime packages
- chess.js – BSD-2-Clause
- react, react-dom, react-router, zustand, i18next, react-i18next,
  i18next-browser-languagedetector – MIT
- dexie, dexie-react-hooks – Apache-2.0
