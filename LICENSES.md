# Third-party notices and asset licences

Completed in Phase 5; this list grows as assets are added.

## Assets
- **Chess pieces**: the piece set bundled with `react-chessboard` (MIT, Ryan Gregory). The package states an MIT licence for the library only; the artwork's own licence is **not confirmed** (the paths resemble the cburnett set, which is CC BY-SA 3.0 / GPL). Must be confirmed or replaced before launch (brief line 743).
- **Logo** (`public/icons/logo.svg`): original artwork made for Shatranj.
- **Fonts**: Baloo 2 and Mukta, self-hosted in `public/fonts/` (downloaded from Google Fonts), SIL Open Font License 1.1.

- **Opening names, ECO codes and moves**: the Lichess `chess-openings` dataset (https://github.com/lichess-org/chess-openings), CC0 / public domain. Processed by `scripts/build-openings.mjs` into `public/openings/openings.json`; every line is replayed with chess.js at build time. The short "idea" notes for 36 openings are original text.

Line icons on buttons (`src/ui/Ico.tsx`): Lucide, ISC licence, © Lucide Contributors, https://lucide.dev/license

## Chess engine
- **Stockfish 19 Lite (single-thread WASM)**: `public/engine/stockfish.js` and `stockfish.wasm`, unmodified builds from the npm package `stockfish` 19.0.2 (https://github.com/nmrugg/stockfish.js, a port of Stockfish, https://stockfishchess.org). Licence: **GPL-3.0**, text in `public/engine/COPYING.txt`. Corresponding source: the repositories above.
- **Maia 1100, 1500 and 1900 networks**: `public/engine/maia-1100.pb.gz`, `maia-1500.pb.gz`, `maia-1900.pb.gz`, unmodified, from https://github.com/CSSLab/maia-chess (release v1.0). Made by the Maia Chess project (CSSLab, University of Toronto; McIlroy-Young et al., KDD 2020), trained on Lichess games. Licence: **GPL-3.0**. `src/engine/maia/` reads them and runs them as plain TypeScript. Its move and policy tables (`tables.ts`) are copied as numbers from Leela Chess Zero (https://github.com/LeelaChessZero/lc0, GPL-3.0), and the input planes, batch-norm folding and weight decoding follow lc0's `encoder.cc`, `network_legacy.cc` and `weights_adapter.cc`.
- **Sheru's voice**: the recordings in `public/voice/` were made on our own computer with **Kokoro-82M v1.0** (https://huggingface.co/hexgrad/Kokoro-82M, by hexgrad), stock voice `am_michael`. Model licence: **Apache-2.0**. The model itself is not in the repo or the app; `scripts/voice-lines.mjs` and `scripts/voice-record.py` make the recordings.
- Because Stockfish runs in every visitor's browser, **this whole project is released under GPL-3.0** (`LICENSE`) and its source must be published with a link in the app. **Before launch:** publish the repository and set `SOURCE_URL` in `src/app/about.ts`; get a lawyer's check.

## Runtime packages
- chess.js – BSD-2-Clause
- react, react-dom, react-router, zustand, i18next, react-i18next,
  i18next-browser-languagedetector – MIT
- dexie, dexie-react-hooks – Apache-2.0
