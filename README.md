# Shatranj (शतरंज)

Learn chess step by step in short lessons, in English and Hindi. A website that can be installed
to your phone's home screen.

## First-time setup
Open PowerShell in `D:\SHATRANJ SHALA` and run:

```powershell
npm install
```

## Run it on the laptop
```powershell
npm run dev
```
Then open http://localhost:5173 in your browser. Press `Ctrl+C` in the terminal to stop.

## Run it on your phone (same Wi-Fi)
```powershell
npm run dev -- --host
```
- Windows Firewall asks once: allow it on **Private networks only**.
- Open the "Network" address Vite prints (like `http://192.168.x.x:5173`) on your phone.
- Installing the app to the home screen needs https, so it only works on a deployed preview (later phase).

## Checks (run one at a time)
```powershell
npm run typecheck
```
```powershell
npm run lint
```
```powershell
npm test
```
```powershell
npm run validate
```

## Where things are
- `src/screens/` – one file per screen.
- `src/i18n/en.json`, `src/i18n/hi.json` – every piece of text in the app. Hindi lines listed in
  `_review` still need a native speaker's check.
- `src/content/lessons/` – one JSON file per lesson (added from Phase 1).
- `src/progress/db.ts` – what is saved on the phone (IndexedDB).
- `scripts/` – the lesson validator and the i18n checker.

Adding a lesson, importing puzzles and deploying are documented as those phases are built.

## Adding a lesson
1. Create `src/content/lessons/<lessonId>.json` (copy one of the sample lessons as a start).
   Moves are written in UCI, like `e2e4`; a promotion looks like `e7e8q`.
2. Add every text key the lesson uses to both `src/i18n/en.json` and `src/i18n/hi.json`.
3. Remove the lesson id from `src/content/TODO.md`.
4. Run the check. It refuses illegal moves, wrong answer lists and missing text:
```powershell
npm run validate
```

## Licence
Shatranj is free software under the **GNU GPL v3** (see `LICENSE`). It includes the Stockfish chess engine
(GPL-3.0) in `public/engine/`. Third-party notices are in `LICENSES.md`.
