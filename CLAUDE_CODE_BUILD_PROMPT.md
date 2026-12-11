# ChessPath: build brief for Claude Code (web version, v1)

> **For Shashank, before you start**
> 1. Install the current **Node.js LTS** from nodejs.org, **Git for Windows**, and **Claude Code**.
> 2. Make an empty folder, for example `D:\chesspath`, and put this file in it.
> 3. Open a terminal in that folder, start Claude Code, and type:
>    `Read CLAUDE_CODE_BUILD_PROMPT.md fully, then do Phase 0 only and stop for my OK.`
> 4. After each phase, check its acceptance list yourself, then say `Do the next phase.`
>
> This file follows the "Chess learning app: full build plan" doc. Where the two differ, the plan doc wins, and Claude Code should ask you.

---

## 0. Who you are and what you're building

You are the lead engineer on **ChessPath**, a Duolingo-style chess course that runs as a website and can be installed to a phone's home screen (a PWA). Your user is Shashank, an MBA student who builds prototypes quickly but isn't a full-time developer. He works on a **Windows laptop** (16 GB RAM, integrated graphics, projects on the D: drive) and tests on an **Android phone**.

**The product in one line:** short lessons with instant feedback teach chess step by step, from absolute beginner upward. Lessons are in **English and Hindi**. Players who already play online can **import their Chess.com or Lichess rating** to start at their real level, and a 6-puzzle check confirms that level.

**Why it exists:** Duolingo Chess already exists. It is free on Android, iOS and the web, covers beginner to about 1500, uses six European languages, and has no rating placement. ChessPath competes on three things:
- Indian languages.
- Rating-based placement from day one.
- A path past 1500 (later phases).

**v1 goal:** a working, installable website with levels 1 to 3, rating import, placement, lessons, simple practice, XP and streaks. It runs entirely in the browser plus one tiny serverless function, on free hosting.

---

## 1. Rules for this project (copy these into `CLAUDE.md` in Phase 0)

1. **Ask Shashank before:**
   - creating any online account;
   - deploying anything;
   - installing anything globally;
   - adding any paid service;
   - adding a dependency not listed in section 4.
2. **No Stockfish anywhere in the website or its functions in v1.** Stockfish is GPL-3.0. If it were shipped to browsers, the code would have to be shared. It may only run on Shashank's laptop, in `scripts/`, to check lesson answers. See section 22.
3. **Every chess move in every lesson must pass `npm run validate`** (chess.js legality, plus the checks in section 8.4). Never hand-write a "correct move" without the validator confirming it.
4. **Don't copy Chess.com's look.** That means its board colours (green/cream), piece set, sounds and move-quality symbols. Don't use the Chess.com or Lichess logos. Plain text like "Import your rating from Chess.com" is fine.
5. **All user-facing text goes through i18n keys.** Never hard-code English in components.
6. **Mobile first.** Build every screen at 360×740 first, then check it at 1280×800.
7. **Store only what is needed.** For a rating import, keep the ratings and the date read. Never store game history.
8. **After each phase:**
   - run `npm run typecheck`, `npm run lint`, `npm test` and `npm run validate`;
   - report the results;
   - list what Shashank should check by hand;
   - stop and wait.
9. Use **Windows-friendly commands** in instructions for Shashank (PowerShell). Inside npm scripts, use cross-platform Node scripts, not bash.
10. If something in this brief is wrong or outdated (an API field, a library API), say so, propose a fix, and ask. Don't guess silently.

---

## 2. Scope of v1

**In v1:**
- Onboarding:
  - language choice (English or Hindi);
  - "your level" choice;
  - rating import from Chess.com or Lichess;
  - 6-puzzle placement check;
  - a 10-puzzle placement test for people without a rating.
- Home path for levels 1 to 3: 26 units, with locked and unlocked states and a "test out" option.
- Lesson player with 4 exercise types: `tapSquare`, `makeMove`, `puzzle` (multi-move, the site plays replies) and `whichIsBetter`.
- Content:
  - full lessons for at least the 3 sample lessons in this file;
  - a skeleton for all 26 units, with 3 complete lessons per level-1 unit (Shashank adds the rest);
  - Lichess puzzles imported for practice and placement.
- Practice screen: themed puzzle sets at the player's level, plus "Puzzles you missed".
- Gamification:
  - XP, daily streak, streak freeze and daily goal;
  - level badges;
  - unit test and test-out.
- Profile and settings: language, re-import rating, reset progress, install help, credits and licences.
- PWA: installable, works offline after the first visit, and shows an update prompt when a new version is deployed.
- `/api/rating` serverless fallback for the rating import.
- Optional, off by default: privacy-friendly milestone counting for the Phase 0 test (section 18.3).

**Not in v1 (don't build; leave clean extension points):**
- accounts and cloud sync;
- leagues and friends;
- reminders and notifications;
- play vs computer;
- Stockfish;
- payments and Pro;
- levels 4 to 10 lesson content;
- spaced-repetition scheduling;
- audio narration;
- languages other than English and Hindi.
- **No hearts or lives.** Mistakes never block the player. This is a deliberate product choice from the plan, to keep the loop kind. Make the gamification code able to take a hearts system later, behind a `features.hearts` flag that stays `false`.

---

## 3. Windows laptop notes (read before Phase 0)

- **Shell:** PowerShell. Give Shashank commands that work there. `&&` works in PowerShell 7 but not in Windows PowerShell 5.1, so put each command on its own line.
- **Project path:** `D:\chesspath`, with no spaces in the path. If `git` warns about line endings, run:
  - `git config core.autocrlf false`
  - add a `.gitattributes` file with `* text=auto eol=lf`.
- **Node version:** use the current LTS. Check that the zstd decompressor exists, since the puzzle import needs it:
  `node -e "console.log(typeof require('zlib').createZstdDecompress)"`
  It should print `function`. If not, update Node, or fall back to the `fzstd` npm package (ask first).
- **Testing on the phone:**
  1. Run `npm run dev -- --host`.
  2. Windows Firewall will ask once; allow it on **Private** networks only.
  3. Open the "Network" URL Vite prints (like `http://192.168.x.x:5173`) on a phone on the same Wi-Fi.
- **The PWA install can't be tested over plain http on the LAN.** Service workers need https, except on `localhost`. Test installing on a deployed preview (section 20).
- **Antivirus:** if `npm install` is very slow, Windows Defender may be scanning `node_modules`. Shashank can add the project folder as an exclusion himself if he wants. Don't change security settings yourself.
- **Memory:** this machine has integrated graphics and 16 GB RAM.
  - Don't run Android emulators.
  - Playwright browsers are about 0.5 to 1 GB. Install only Chromium plus WebKit, and only in Phase 8.
- **The puzzle file is large.** Download `lichess_db_puzzle.csv.zst` to `D:\chesspath-data\` (outside the repo) and never commit it.

---

## 4. Tech stack and versions

Versions below are the latest on npm on **8 Dec 2026**.
- Install these major versions and let npm pick the newest minor.
- Commit `package-lock.json`.
- If a peer-dependency conflict appears, use the newest version that installs cleanly, and tell Shashank which one.

| Purpose | Package | Version checked | Licence | Notes |
|---|---|---|---|---|
| Build tool | `vite` | 8.4.x | MIT | React + TS template |
| UI | `react`, `react-dom` | 19.3.x | MIT | |
| Language | `typescript` | 7.0.x | Apache-2.0 | `strict: true`. If TS 7 breaks any tool, fall back to the latest 5.x/6.x and say so |
| Routing | `react-router` | 8.5.x | MIT | Needs React ≥ 19.2.7. Use library ("data") mode with `createBrowserRouter`; no framework/SSR mode |
| Chess rules | `chess.js` | 1.4.x | BSD-2-Clause | All legality, FEN and SAN/UCI handling |
| Board | `react-chessboard` | 5.12.x | MIT | v5 uses a single `options` prop. Read its README before coding. Must support **tap-to-move**. If it doesn't, build `src/chess/SvgBoard.tsx` yourself (see 13.1) |
| Local database | `dexie`, `dexie-react-hooks` | 4.4.x / 4.4.x | Apache-2.0 | IndexedDB wrapper |
| State | `zustand` | 5.1.x | MIT | UI and session state only; persistent data lives in Dexie |
| i18n | `i18next`, `react-i18next`, `i18next-browser-languagedetector` | 27.2.x / 18.0.x / 8.3.x | MIT | |
| PWA | `vite-plugin-pwa` | 2.0.x | MIT | Supports Vite 8. Uses Workbox |
| Fonts | `@fontsource/noto-sans`, `@fontsource/noto-sans-devanagari` | 5.3.x | OFL-1.1 | Self-hosted, so Hindi renders offline |
| CSV parse (scripts only) | `papaparse` | 5.7.x | MIT | Or a hand-rolled line splitter. The Lichess CSV has no quoted commas in practice, but use a parser to be safe |
| Unit tests | `vitest` | 5.1.x | MIT | Plus `@testing-library/react` and `jsdom` |
| E2E tests (Phase 8) | `@playwright/test` | 1.65.x | Apache-2.0 | Chromium + WebKit only |
| Serverless | Cloudflare Pages Functions, via `wrangler` | 4.x | MIT / Apache-2.0 | Dev dependency only; for local function testing and deploy |
| Lint/format | `eslint` (flat config), `typescript-eslint`, `eslint-plugin-react-hooks`, `prettier` | latest | MIT | |

Don't add any other runtime dependency without asking. No UI kit: write plain CSS with CSS variables (section 16).

---

## 5. Folder structure

```
chesspath/
├─ CLAUDE.md                      # rules from section 1
├─ CLAUDE_CODE_BUILD_PROMPT.md    # this file
├─ README.md                      # how to run, test, deploy (for Shashank)
├─ LICENSES.md                    # third-party notices (chess.js, react-chessboard, fonts, Lichess CC0 credit…)
├─ index.html
├─ vite.config.ts                 # React + PWA plugin
├─ tsconfig.json
├─ eslint.config.js
├─ .gitattributes                 # * text=auto eol=lf
├─ .gitignore                     # node_modules, dist, .wrangler, *.zst, *.csv
├─ functions/
│  └─ api/
│     └─ rating.ts                # Cloudflare Pages Function: GET /api/rating
├─ public/
│  ├─ icons/                      # 192, 512, maskable-512, apple-touch-icon-180 (original artwork)
│  ├─ pieces/                     # piece SVGs with a licence you're sure of (see 13.1)
│  ├─ sounds/                     # move.mp3, capture.mp3, correct.mp3, wrong.mp3 (original or CC0)
│  └─ puzzles/
│     ├─ index.json               # list of files + counts + checksum, written by import script
│     ├─ placement.json           # ~60 puzzles per level, levels 1–10
│     └─ practice-level-1.json … practice-level-3.json  # practice puzzles for v1 levels
├─ scripts/
│  ├─ import-puzzles.mjs          # Lichess CSV.zst → public/puzzles/*.json
│  ├─ validate-lessons.mjs        # fails on any illegal or wrong lesson data
│  ├─ check-i18n.mjs              # every key used exists in en.json and hi.json
│  └─ stockfish-check.mjs         # OPTIONAL, laptop only, never shipped (section 22)
├─ src/
│  ├─ main.tsx
│  ├─ app/
│  │  ├─ router.tsx
│  │  ├─ AppShell.tsx             # top bar (streak, XP), content column, update toast
│  │  └─ features.ts              # feature flags: hearts=false, analytics=false
│  ├─ screens/
│  │  ├─ Welcome.tsx
│  │  ├─ YourLevel.tsx
│  │  ├─ RatingImport.tsx
│  │  ├─ PlacementCheck.tsx
│  │  ├─ HomePath.tsx
│  │  ├─ Lesson.tsx
│  │  ├─ LessonComplete.tsx
│  │  ├─ Practice.tsx
│  │  └─ Profile.tsx
│  ├─ chess/
│  │  ├─ Board.tsx                # wrapper: react-chessboard or SvgBoard, same props
│  │  ├─ SvgBoard.tsx             # fallback board (only if needed)
│  │  ├─ moves.ts                 # uci<->san helpers, legal targets, apply line
│  │  └─ exercise/
│  │     ├─ types.ts
│  │     ├─ checkAnswer.ts        # pure functions, fully unit-tested
│  │     ├─ TapSquare.tsx
│  │     ├─ MakeMove.tsx
│  │     ├─ Puzzle.tsx
│  │     └─ WhichIsBetter.tsx
│  ├─ content/
│  │  ├─ levels.ts                # levels 1–10 metadata + units for 1–3 (section 9)
│  │  ├─ lessons/                 # one JSON file per lesson: L1-U05-01.json …
│  │  └─ loadLesson.ts
│  ├─ rating/
│  │  ├─ fetchRating.ts           # browser-first, proxy fallback
│  │  ├─ mapRatingToLevel.ts      # pure, unit-tested
│  │  └─ usernames.ts             # validation
│  ├─ placement/
│  │  ├─ sixPuzzleCheck.ts        # pure
│  │  └─ tenPuzzleTest.ts         # pure, adaptive
│  ├─ puzzles/
│  │  ├─ puzzleStore.ts           # download level files → Dexie
│  │  └─ selectPuzzles.ts         # by level band + themes, avoids repeats
│  ├─ progress/
│  │  ├─ db.ts                    # Dexie schema (section 7)
│  │  ├─ xp.ts                    # pure
│  │  ├─ streak.ts                # pure, date logic
│  │  └─ unlocks.ts               # pure
│  ├─ i18n/
│  │  ├─ index.ts
│  │  ├─ en.json
│  │  ├─ hi.json
│  │  └─ glossary.md              # chess terms per language (section 15)
│  ├─ pwa/
│  │  ├─ registerSW.ts            # update toast
│  │  └─ installPrompt.ts         # beforeinstallprompt + iOS tip
│  └─ styles/
│     ├─ tokens.css               # colours, spacing, type (section 16)
│     └─ global.css
└─ tests/
   ├─ unit/                       # vitest
   └─ e2e/                        # playwright (Phase 8)
```

---

## 6. npm scripts

```json
{
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview",
    "typecheck": "tsc -b --noEmit",
    "lint": "eslint .",
    "test": "vitest run",
    "test:watch": "vitest",
    "validate": "node scripts/validate-lessons.mjs && node scripts/check-i18n.mjs",
    "puzzles": "node scripts/import-puzzles.mjs --in D:/chesspath-data/lichess_db_puzzle.csv.zst",
    "fn:dev": "npm run build && wrangler pages dev dist",
    "e2e": "playwright test"
  }
}
```

`npm run build` must also run `validate` first (use a `prebuild` script), so a broken lesson can never be deployed.

---

## 7. Data models

### 7.1 Content types (`src/chess/exercise/types.ts`, `src/content/levels.ts`)

```ts
export type Uci = string; // "e2e4", "e7e8q"
export type Square = string; // "a1".."h8"

export type LevelId = 1|2|3|4|5|6|7|8|9|10;

export interface Level {
  id: LevelId;
  nameKey: string;               // "level.1.name" -> "Foundations"
  goalKey: string;               // "level.1.goal" -> "Play a full legal game"
  chesscomRapid: [number, number|null];   // inclusive band, null = no upper bound
  lichessRapid: [number, number|null];
  puzzleBand: [number, number];  // Lichess puzzle rating band used for practice/placement (assumption, tune later)
  placementThemes: string[];     // Lichess theme tags used for the 6-puzzle check
  units: Unit[];                 // empty for levels 4–10 in v1
}

export interface Unit {
  id: string;                    // "L1-U05"
  level: LevelId;
  order: number;
  titleKey: string;
  lessonIds: string[];           // "L1-U05-01" …
  practiceThemes: string[];      // Lichess themes for this unit's practice (may be empty)
}

export type Exercise =
  | TapSquareExercise
  | MakeMoveExercise
  | PuzzleExercise
  | WhichIsBetterExercise;

interface ExerciseBase {
  id: string;                    // unique inside the lesson: "e1"
  fen: string;                   // full FEN, side to move = the player
  promptKey: string;
  hintKey?: string;
  explainKey: string;            // shown after the answer (right or wrong)
}

export interface TapSquareExercise extends ExerciseBase {
  type: "tapSquare";
  kind: "legalMoves" | "custom";
  fromSquare?: Square;           // required when kind = legalMoves
  targets: Square[];             // the player must tap all of these and no others
}

export interface MakeMoveExercise extends ExerciseBase {
  type: "makeMove";
  goal: "specific" | "mateInOne" | "capture";
  correct: Uci[];                // every acceptable move
}

export interface PuzzleExercise extends ExerciseBase {
  type: "puzzle";
  line: Uci[];                   // player, reply, player, reply, … ; must end on a player move
  acceptAltMates?: boolean;      // if true, any mating move on the last ply counts
}

export interface WhichIsBetterExercise extends ExerciseBase {
  type: "whichIsBetter";
  options: { move: Uci; reasonKey: string }[]; // exactly 2
  correctIndex: 0 | 1;
}

export interface Lesson {
  id: string;                    // "L1-U05-01"
  level: LevelId;
  unitId: string;
  order: number;
  titleKey: string;
  exercises: Exercise[];         // 8–12 in a finished lesson (samples may have fewer)
}
```

### 7.2 Puzzle (as stored after import)

```ts
export interface Puzzle {
  id: string;            // Lichess PuzzleId
  fen: string;           // position AFTER the opponent's first move (already applied by the import script)
  solution: Uci[];       // player move, reply, player move, … (Lichess Moves minus the first move)
  rating: number;
  themes: string[];
  popularity: number;
  nbPlays: number;
  gameUrl: string;       // for the credit link "from a Lichess game"
}
```

**Important:** in the Lichess CSV, `FEN` is the position *before* the opponent's move, and the first UCI in `Moves` is that opponent move. The import script must apply it, so that stored `fen` has the player to move and `solution` starts with the player's move. Unit-test this with a known row.

### 7.3 Local database (`src/progress/db.ts`, Dexie)

```ts
db.version(1).stores({
  settings:   'key',                       // { key: 'main', language, dailyGoal, onboarded, startLevel, installTipShown, analyticsOptIn }
  rating:     'key',                       // { key: 'main', site, username, rapid?, blitz?, used: 'rapid'|'blitz'|null, mappedLevel, readAt }
  progress:   'lessonId, unitId, level',   // { lessonId, unitId, level, completedAt, perfect, mistakes, xp }
  units:      'unitId, level',             // { unitId, level, status: 'locked'|'open'|'done'|'testedOut', testBest? }
  daily:      'date',                      // { date: 'YYYY-MM-DD' (local), xp, lessons, puzzles, goalMet }
  streak:     'key',                       // { key: 'main', current, best, lastActiveDate, freezes, freezeUsedDates: string[] }
  badges:     'id',                        // { id: 'level-1', earnedAt }
  puzzles:    'id, rating, *themes, bucket', // bucket = 'placement' | 'practice-1' | 'practice-2' | 'practice-3'
  puzzleLog:  '++seq, puzzleId, at, correct',
  meta:       'key'                        // { key: 'puzzlesVersion', value: '<checksum>' }
});
```

After the first finished lesson, call `navigator.storage.persist()` once and save the result. If it returns false, add a small note under Profile → "Your progress is saved on this phone; clearing browser data erases it."

---

## 8. Lesson format and sample lessons

### 8.1 Rules for lesson JSON
- One file per lesson in `src/content/lessons/`, named `<lessonId>.json`.
- **Moves are UCI** (`e2e4`, promotions `e7e8q`). The UI shows SAN in the player's language (section 15).
- Text never lives in lesson files, only i18n keys. Key pattern: `lesson.<lessonId>.<exerciseId>.<prompt|hint|explain>`, and for whichIsBetter reasons `lesson.<lessonId>.<exerciseId>.r0` and `.r1`.
- Every FEN must have exactly one king per side and be legal (chess.js loads it without error). The side to move must be the player.

### 8.2 Lesson flow (lesson player behaviour)
- The lesson runs exercises in order. A progress bar shows done/total.
- **First wrong try:** show the hint (if any) and a gentle shake, then let the player try again.
- **Second wrong try:** show the correct answer on the board (animate it), then the explanation, and mark the exercise as a **mistake**. Re-queue a copy at the end of the lesson. The copy counts once and isn't re-queued again.
- **Right answer:** green flash, correct sound, explanation shown for at least 1.2 s with a "Continue" button. Don't advance automatically.
- **Perfect lesson** = zero mistakes.
- **Quitting** mid-lesson: confirm dialog ("Your progress in this lesson will be lost"), no penalty.

### 8.3 Sample lessons (validated with chess.js 1.4.0 on 8 Dec 2026)

**`src/content/lessons/L1-U05-01.json`** (Level 1, Unit "The knight")
```json
{
  "id": "L1-U05-01",
  "level": 1,
  "unitId": "L1-U05",
  "order": 1,
  "titleKey": "lesson.L1-U05-01.title",
  "exercises": [
    {
      "id": "e1",
      "type": "tapSquare",
      "kind": "legalMoves",
      "fen": "4k3/8/8/8/3N4/8/8/4K3 w - - 0 1",
      "fromSquare": "d4",
      "targets": ["b3", "b5", "c2", "c6", "e2", "e6", "f3", "f5"],
      "promptKey": "lesson.L1-U05-01.e1.prompt",
      "hintKey": "lesson.L1-U05-01.e1.hint",
      "explainKey": "lesson.L1-U05-01.e1.explain"
    },
    {
      "id": "e2",
      "type": "tapSquare",
      "kind": "legalMoves",
      "fen": "4k3/8/8/8/8/8/8/N3K3 w - - 0 1",
      "fromSquare": "a1",
      "targets": ["b3", "c2"],
      "promptKey": "lesson.L1-U05-01.e2.prompt",
      "hintKey": "lesson.L1-U05-01.e2.hint",
      "explainKey": "lesson.L1-U05-01.e2.explain"
    },
    {
      "id": "e3",
      "type": "makeMove",
      "goal": "capture",
      "fen": "4k3/8/8/2r5/8/3N4/8/4K3 w - - 0 1",
      "correct": ["d3c5"],
      "promptKey": "lesson.L1-U05-01.e3.prompt",
      "hintKey": "lesson.L1-U05-01.e3.hint",
      "explainKey": "lesson.L1-U05-01.e3.explain"
    }
  ]
}
```

**`src/content/lessons/L2-U03-01.json`** (Level 2, Unit "Mate in 1")
```json
{
  "id": "L2-U03-01",
  "level": 2,
  "unitId": "L2-U03",
  "order": 1,
  "titleKey": "lesson.L2-U03-01.title",
  "exercises": [
    {
      "id": "e1",
      "type": "makeMove",
      "goal": "mateInOne",
      "fen": "6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1",
      "correct": ["a1a8"],
      "promptKey": "lesson.L2-U03-01.e1.prompt",
      "hintKey": "lesson.L2-U03-01.e1.hint",
      "explainKey": "lesson.L2-U03-01.e1.explain"
    },
    {
      "id": "e2",
      "type": "makeMove",
      "goal": "mateInOne",
      "fen": "7k/8/6K1/8/8/8/8/Q7 w - - 0 1",
      "correct": ["a1a8", "a1g7"],
      "promptKey": "lesson.L2-U03-01.e2.prompt",
      "hintKey": "lesson.L2-U03-01.e2.hint",
      "explainKey": "lesson.L2-U03-01.e2.explain"
    },
    {
      "id": "e3",
      "type": "whichIsBetter",
      "fen": "4k3/8/8/3n4/4P3/8/8/4K3 w - - 0 1",
      "options": [
        { "move": "e4d5", "reasonKey": "lesson.L2-U03-01.e3.r0" },
        { "move": "e4e5", "reasonKey": "lesson.L2-U03-01.e3.r1" }
      ],
      "correctIndex": 0,
      "promptKey": "lesson.L2-U03-01.e3.prompt",
      "explainKey": "lesson.L2-U03-01.e3.explain"
    }
  ]
}
```
(Exercise e3 is a "free piece" reminder. Move it to unit L2-U02 "Don't leave pieces hanging" when the real lessons are written.)

**`src/content/lessons/L3-U01-01.json`** (Level 3, Unit "Forks")
```json
{
  "id": "L3-U01-01",
  "level": 3,
  "unitId": "L3-U01",
  "order": 1,
  "titleKey": "lesson.L3-U01-01.title",
  "exercises": [
    {
      "id": "e1",
      "type": "puzzle",
      "fen": "r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1",
      "line": ["b5c7", "e8d7", "c7a8"],
      "promptKey": "lesson.L3-U01-01.e1.prompt",
      "hintKey": "lesson.L3-U01-01.e1.hint",
      "explainKey": "lesson.L3-U01-01.e1.explain"
    }
  ]
}
```
In e1, after `b5c7+` Black has five king moves (Kd7, Kd8, Ke7, Kf7, Kf8). The site always plays the scripted reply `e8d7`. The validator must confirm the reply is legal and that the final player move `c7a8` captures the rook.

### 8.4 What `scripts/validate-lessons.mjs` must check (fail the build on any error)
1. The JSON matches the TypeScript types: required fields present, ids unique in the lesson, and lesson id = file name.
2. `unitId` exists in `levels.ts`, and the lesson id appears in that unit's `lessonIds`. Every id in `lessonIds` has a file, or is listed in `content/TODO.md` as not yet written; print the count.
3. Every FEN loads in chess.js. The side to move equals the player's colour.
4. **tapSquare / legalMoves:** `targets` exactly equals the set of legal destinations of `fromSquare`.
5. **makeMove:** every `correct` move is legal, and:
   - `goal: "mateInOne"`: each listed move mates, **and** the list contains *every* mating move;
   - `goal: "capture"`: each listed move is a capture.
6. **puzzle:** every move in `line` is legal in sequence, the line has odd length (it ends on the player's move), and if `acceptAltMates` the last position is checkmate.
7. **whichIsBetter:** exactly 2 options, both legal.
8. Every key referenced exists in `en.json` and `hi.json` (check-i18n does this for the whole app too).
9. Print a summary: lessons per unit, exercises per lesson, and warnings for lessons with fewer than 8 exercises (warning only, not failure, while content is in progress).

---

## 9. Levels and units (`src/content/levels.ts`)

| Level | Name | Chess.com rapid | Lichess rapid (approx.) | Puzzle band (assumption) | Placement themes |
|---|---|---|---|---|---|
| 1 | Foundations | no rating, or under 400 | under 800 | 400–599 | mateIn1, hangingPiece |
| 2 | First games | 400–599 | 800–979 | 500–799 | mateIn1, hangingPiece, oneMove |
| 3 | Tactics basics | 600–799 | 980–1164 | 800–1199 | fork, pin, skewer, discoveredAttack, mateIn2 |
| 4 | Club starter | 800–999 | 1165–1351 | 1200–1449 | backRankMate, deflection, attraction, capturingDefender, pawnEndgame |
| 5 | Club player | 1000–1199 | 1352–1517 | 1450–1699 | rookEndgame, advantage, middlegame |
| 6 | Strong club | 1200–1399 | 1518–1658 | 1700–1899 | sacrifice, kingsideAttack, long |
| 7 | Advanced | 1400–1599 | 1659–1792 | 1900–2099 | quietMove, defensiveMove, queenEndgame |
| 8 | Expert | 1600–1799 | 1793–1937 | 2100–2299 | sacrifice, veryLong, endgame |
| 9 | Candidate master | 1800–1999 | 1938–2099 | 2300–2499 | veryLong, crushing |
| 10 | Master track | 2000+ | 2100+ | 2500+ | veryLong |

- The Lichess column comes from the plan doc's conversion and is approximate.
- Puzzle bands and themes are my assumptions. Tune them from real data.
- Before using a theme, confirm the tag exists in the downloaded CSV. The import script should print all theme tags with counts.

**Units for levels 1 to 3 (26 units; ids fixed, lesson ids `<unitId>-01` … `-05`):**

| Unit id | Title (en) | Practice themes |
|---|---|---|
| L1-U01 | The board and squares | — |
| L1-U02 | The rook | — |
| L1-U03 | The bishop | — |
| L1-U04 | The queen | — |
| L1-U05 | The knight | — |
| L1-U06 | The king | — |
| L1-U07 | The pawn | — |
| L1-U08 | Capturing | hangingPiece |
| L1-U09 | Check | — |
| L1-U10 | The idea of checkmate | mateIn1 |
| L1-U11 | Castling, en passant, promotion | promotion |
| L1-U12 | Draws and stalemate | — |
| L2-U01 | Piece values | — |
| L2-U02 | Don't leave pieces hanging | hangingPiece |
| L2-U03 | Mate in 1 | mateIn1 |
| L2-U04 | King and queen vs king | — |
| L2-U05 | King and rook vs king | — |
| L2-U06 | Opening rules: centre, develop, castle | opening |
| L2-U07 | Reading chess notation | — |
| L3-U01 | Forks | fork |
| L3-U02 | Pins | pin |
| L3-U03 | Skewers | skewer |
| L3-U04 | Discovered attacks | discoveredAttack |
| L3-U05 | Double check | doubleCheck |
| L3-U06 | Mate in 2 | mateIn2 |
| L3-U07 | Checks, captures, threats | — |

Each unit has 5 lessons plus a unit test.
- **Unit test:** 10 exercises drawn from that unit's lessons. Use puzzles with the unit's themes where the lessons are too few. Pass mark: 8/10.
- **Test out:** the same test, opened from a locked unit. Passing marks that unit and every earlier unit in the level as `testedOut`.

---

## 10. Rating import

### 10.1 Sources

| Site | Request | Fields used |
|---|---|---|
| Chess.com | `GET https://api.chess.com/pub/player/{username}/stats` (username lower-cased) | `chess_rapid.last.rating`, `chess_rapid.record.{win,loss,draw}` (games = sum); same for `chess_blitz` |
| Lichess | `GET https://lichess.org/api/user/{username}` | `perfs.rapid.rating`, `perfs.rapid.games`, `perfs.rapid.prov`; same for `perfs.blitz` |

- `chess_rapid` follows Chess.com's naming pattern but wasn't shown verbatim in its docs. Test with a real username on day one, and adjust if the field differs.
- Chess.com data can be up to 12 to 24 hours old.
- Both APIs want one request at a time. On HTTP 429, wait 60 seconds before retrying.

### 10.2 Flow (`src/rating/fetchRating.ts`)
1. Validate the username locally (`src/rating/usernames.ts`):
   - Chess.com: 3–25 chars, `[A-Za-z0-9_-]`;
   - Lichess: 2–30 chars, `[A-Za-z0-9_-]`.
   - These limits are assumptions; reject obviously bad input only.
2. **Try the browser first:** `fetch` the site URL directly, with a timeout of 8 s.
3. If that throws (CORS or network) or returns a non-JSON or 5xx response, **fall back** to `GET /api/rating?site=chesscom|lichess&user=<name>` with an 8 s timeout.
4. Both paths return the same normalised shape:
   ```ts
   interface RatingResult {
     site: 'chesscom' | 'lichess';
     username: string;
     rapid?: { rating: number; games: number; provisional: boolean };
     blitz?: { rating: number; games: number; provisional: boolean };
     fetchedAt: string; // ISO
     via: 'browser' | 'proxy';
   }
   ```
   Chess.com has no provisional flag here, so set `provisional = games < 20`.
5. Log `via` in dev builds. In Phase 2 report which path actually worked on Shashank's phone for each site.
6. **Errors (each with its own i18n message):**
   - not found (404);
   - closed or disabled account (Lichess `disabled: true`);
   - rate limited (429: "Please wait a minute and try again", with a countdown);
   - offline;
   - unknown.
   - Never show raw error text.

### 10.3 The serverless fallback (`functions/api/rating.ts`)
- Cloudflare Pages Function, `onRequestGet`.
- **Not an open proxy:**
  - Accepts only `site` ∈ {`chesscom`, `lichess`} and a username matching the regex above.
  - Builds the upstream URL itself.
  - Returns only the normalised `RatingResult`, never the upstream body.
- Sends a `User-Agent` like `ChessPath/0.1 (contact: CONTACT_EMAIL)`. Read `CONTACT_EMAIL` from an environment variable (`env.CONTACT_EMAIL`), never hard-coded. Shashank sets it in the Cloudflare dashboard later.
- Makes exactly **one** upstream request per call. On upstream 429, returns 429 with a `Retry-After: 60` header.
- Caches successful results for 1 hour with the Workers Cache API (key = site + lower-cased username).
- Returns `Cache-Control: no-store` to the browser, so the service worker never caches it.
- CPU budget: the free plan allows 10 ms CPU per request, so do no heavy work. JSON parsing of these small responses is fine.
- **Local test:**
  - `npm run fn:dev`, then open `http://localhost:8788/api/rating?site=lichess&user=<a real username>`.
  - Check the current Wrangler docs for the exact `pages dev` syntax. Tell Shashank if it changed.

### 10.4 Which rating to use and how to map it
1. Use **rapid** if `games >= 20` and not provisional.
2. Else use **blitz**, if present and `games >= 20`. Mark `fromBlitz = true` and show "Based on your blitz rating, a rough guide".
3. Else: no usable rating. Offer the 10-puzzle test.
4. Map with the table in section 9, using the site's own column. Implement `mapRatingToLevel(site, rating): LevelId` as a pure function. Unit-test every band edge:
   - Chess.com: 399→1, 400→2, 599→2, 600→3, 799→3, 800→4, 999→4, 1000→5, 1999→9, 2000→10.
   - Lichess: 799→1, 800→2, 979→2, 980→3, 1164→3, 1165→4, 1351→4, 1352→5, 1517→5, 1518→6, 1658→6, 1659→7, 1792→7, 1793→8, 1937→8, 1938→9, 2099→9, 2100→10.
5. Show the result on screen 3:
   - the rating found;
   - which one was used (rapid or blitz);
   - the level;
   - a "That's me" button, which goes to the 6-puzzle check;
   - a "Not me / try again" button.
6. Store only `{site, username, rapid, blitz, used, mappedLevel, readAt}`.

---

## 11. Placement

### 11.1 Six-puzzle check (after an import), `src/placement/sixPuzzleCheck.ts`
- **Mapped level 1:** skip the check and start at level 1.
- **Otherwise:**
  - Pick 6 placement puzzles from the mapped level's `puzzleBand` and `placementThemes`, avoiding duplicates.
  - The player solves each like a normal puzzle, with no hints. One wrong move means the puzzle is wrong; show the solution, then move on.
  - **5–6 right:** keep the level. **3–4 right:** drop one level. **0–2 right:** drop two levels. Never below 1.
- **Result screen:** "You start at Level N: <name>". Add the honest line "This is a starting point; you can test out of units any time."

### 11.2 Ten-puzzle test (no rating), `src/placement/tenPuzzleTest.ts`
- An adaptive staircase. Start at level 3's band.
- **Right:** the next puzzle comes from one level higher, up to 10. **Wrong:** one level lower, down to 1.
- **Result** = the floor of the average level of the last 4 puzzles answered, clamped to 1–10.
- "I'm new" on screen 2 skips the test and starts at level 1.
- Unit-test with scripted answer sequences:
  - all right → 6 or above;
  - all wrong → 1;
  - alternating → about 3.

### 11.3 Placement above level 3 (v1 has content only for 1–3)
- Store `startLevel` as placed.
- Units in levels below `startLevel` become `open`, so they can be reviewed. They aren't marked done.
- **Home path for a startLevel above 3:**
  - Show the level card for that level with "Lessons for Level N are coming. Meanwhile: practice puzzles at your level."
  - Show a "Review levels 1–3" section.
  - Practice uses the placement puzzles in that level's band.
- Never pretend content exists.

---

## 12. Lichess puzzle import (`scripts/import-puzzles.mjs`)

- **Input:** `lichess_db_puzzle.csv.zst`, downloaded by Shashank from https://database.lichess.org/ (puzzles section; CC0).
  - Columns: `PuzzleId,FEN,Moves,Rating,RatingDeviation,Popularity,NbPlays,Themes,GameUrl,OpeningTags`.
  - Newer files may also have `DailyDate`. Read the header row and map by name, never by position.
- **Stream it.** It has millions of rows, so never load it all into memory:
  - `fs.createReadStream` → `zlib.createZstdDecompress()` → `readline`.
- **Filters:**
  - `Popularity > 50`
  - `NbPlays >= 100`
  - `RatingDeviation <= 90`
  - These thresholds are assumptions, and the script prints how many rows each one removes.
- **For each kept row:**
  1. Apply the first move of `Moves` to `FEN` with chess.js to get the stored `fen`.
  2. Store the remaining moves as `solution`.
  3. Skip rows where any move is illegal, and count them.
- **Buckets (deterministic: sort by `PuzzleId` hash and take the first N, so reruns give the same files):**
  - `practice-level-1/2/3.json`: about 20,000 puzzles in total across ratings 400–1199, split by the level puzzle bands. Weight them towards each level's unit practice themes.
  - `placement.json`: about 60 per level for all 10 levels, by `puzzleBand` and `placementThemes`, so about 600 in total.
- **Output:**
  - Minified JSON arrays of `Puzzle`.
  - `public/puzzles/index.json` with file names, counts, the generation date and a SHA-256 of each file.
  - Every file must be **under 25 MiB**, Cloudflare Pages' per-file limit. Fail if not.
- **Print:**
  - counts per bucket and per theme;
  - all theme tags with counts, so section 9's theme names can be checked.
- **The site's puzzle loading (`src/puzzles/puzzleStore.ts`):**
  - Download `placement.json` during onboarding.
  - Download `practice-level-N.json` the first time the player opens that level's practice.
  - Put them into Dexie and record the checksum in `meta`.
  - If `index.json` shows a new checksum, replace that bucket in the background.
- **Credit:** Profile → Credits says "Puzzles from the Lichess open database (CC0)". Each puzzle screen has a small "from a Lichess game" link (`gameUrl`), opened in a new tab.

---

## 13. Board and exercise engine

### 13.1 Board (`src/chess/Board.tsx`)
- One wrapper component with these props:
  - `fen`, `orientation`, `onTapSquare`, `onMove(uci)`;
  - `highlights` (squares + style: selected, legal-target, right, wrong, last-move);
  - `arrows?`, `interactive`, `animateMove?`.
- **Day-1 spike (Phase 1):** try `react-chessboard` v5. It must do all of these:
  1. tap a piece, then tap a target square, to move (tap-to-move);
  2. drag to move with touch;
  3. custom square colours and highlight styles;
  4. custom piece SVGs;
  5. no visible lag on a mid-range Android phone.
- If any of these fails, write `SvgBoard.tsx`:
  - an 8×8 grid of `<button>` squares inside a square container;
  - pieces as `<img>` of SVG files;
  - tap-to-move first; drag optional, with Pointer Events.
- Report which board you chose and why.
- **Pieces:**
  - Use a set whose licence you've confirmed and recorded in `LICENSES.md`.
  - Don't use Chess.com's pieces.
  - Many popular open sets (for example "cburnett") are CC BY-SA or GPL, which bring share-alike conditions. Tell Shashank the licence of any set before using it.
  - Preferred: a CC0 or MIT set, or simple original SVGs.
- **Promotion:** show a 4-piece picker. Lessons specify promotion in UCI.
- **Coordinates:** files and ranks shown on the board edge, in Latin letters in every language (standard in Indian chess too).

### 13.2 Answer checking (`src/chess/exercise/checkAnswer.ts`, pure, 100% unit-tested)
- `tapSquare`: the player taps squares to toggle them, then taps Check.
  - Right if the tapped set equals `targets`.
  - On a wrong try, show which were right, missing (outlined) or extra (red).
- `makeMove`: right if the played UCI is in `correct`. An illegal move isn't counted as a try: the piece snaps back with a small shake.
- `puzzle`:
  - The player must play `line[0]`. Then the site plays `line[1]` after 400 ms, and so on.
  - With `acceptAltMates`, any mating last move is accepted.
  - A wrong legal move counts as a wrong try. Take it back and let the player try again from the same position.
- `whichIsBetter`:
  - Show the two moves as buttons in SAN.
  - Preview on the board: an arrow for each option, and the selected option animated.
  - After the answer, show both reasons.

---

## 14. Screens (all mobile-first, single column, max width 480 px, centred on wide screens)

**Global:**
- Top bar on Home, Practice and Profile: streak flame + number, XP total, daily goal ring.
- Bottom tab bar on those three screens: Learn, Practice, Profile.
- Lessons are full-screen, with no tab bar.
- Tap targets ≥ 44×44 px. Nothing hover-only.
- Every screen has **loading, empty, error and offline** states as listed.

1. **Welcome and language (`/welcome`)**
   - Logo, one-line pitch, two big buttons: "English" and "हिन्दी".
   - Pre-select from the browser language.
   - The choice is saved and can be changed in Profile.
   - First visit only; after onboarding, `/` goes to Home.
2. **Your level (`/start`)**
   - Four cards: "I'm new to chess", "I play on Chess.com", "I play on Lichess", "Test me with puzzles".
3. **Rating import (`/start/import/:site`)**
   - Username field (no autocorrect, no auto-capitalise) and an "Import" button.
   - Small note: "We only read your public rating. No password, no game history."
   - States:
     - *loading*: spinner + "Asking Chess.com…";
     - *found*: rating card (section 10.4);
     - *not found*: suggestion to check spelling;
     - *rate limited*: 60 s countdown;
     - *offline*: "Connect to the internet to import, or take the puzzle test";
     - *no usable rating*: offer the test.
4. **Placement check (`/start/check`)**
   - Puzzle board, "Puzzle 3 of 6", no hints, a skip button (counts as wrong).
   - End: result card + "Start learning".
   - The 10-puzzle test uses the same screen with "of 10".
5. **Home path (`/`)**
   - A level header (name + goal).
   - Units as nodes on a winding vertical path. Each node shows its state: locked, open, in progress (ring shows lessons done/5), done, tested out.
   - Tapping an open node opens a sheet: lesson list, a "Start" or "Continue" button, and "Unit test". A locked node's sheet offers "Test out".
   - A sticky "Continue" button jumps to the next lesson.
   - Level switcher at the top for levels the player has opened.
   - *Empty* (levels above 3): see section 11.3.
6. **Lesson (`/lesson/:lessonId`)**
   - Close (X), progress bar, instruction line, board, hint button (when `hintKey` exists), "Check" or "Continue" button.
   - An explanation panel slides up after an answer.
   - *Error*: if the lesson file fails to load, show "This lesson couldn't load" + Back.
7. **Lesson complete (`/lesson/:lessonId/done`)**
   - XP earned (with the perfect bonus called out), mistakes count, streak flame animation if the streak grew today, daily goal progress.
   - Buttons: "Next lesson", "Back to path".
8. **Practice (`/practice`)**
   - "Puzzles you missed": the last 30 wrong puzzles, newest first.
   - "Themed sets": cards per theme at the player's level, 10 puzzles each.
   - Each solved puzzle adds 2 XP.
   - 5 practice puzzles in a day count for the streak.
   - *Offline*: works with puzzles already saved. If none are saved yet, show "Connect once to download puzzles".
9. **Profile and settings (`/profile`)**
   - Streak (current/best), XP, badges grid, language, daily goal (1/3/5).
   - Imported rating + date, with a "Re-import" button.
   - "Add to home screen" help.
   - Credits and licences.
   - "Reset all progress": type RESET to confirm.
   - App version.

**Install prompt (`src/pwa/installPrompt.ts`):**
- **Android Chrome:** capture `beforeinstallprompt` and show an "Install ChessPath" button on Home, at most once a day, only after the first finished lesson.
- **iOS Safari (not standalone):** after the first finished lesson, show a one-time sheet: "Tap Share, then Add to Home Screen" with a simple illustration.
- Never nag: once dismissed, show it again only from Profile.

**Update toast:** when a new service worker is waiting, show "New version available" with a "Reload" button.

---

## 15. Languages (i18n)

- `i18next` + `react-i18next` + `i18next-browser-languagedetector`. Order: saved setting, then `navigator.language`, then `en`. Supported: `en`, `hi`. Load the JSON files with static imports so they are precached for offline use.
- **Key naming:** `screen.<screen>.<thing>`, `level.<n>.name|goal`, `unit.<unitId>.title`, `lesson.<lessonId>.<exerciseId>.<field>`, `error.<code>`, `piece.<k|q|r|b|n|p>`.
- **SAN in Hindi:** show moves with Hindi piece names in words where a move is described in a sentence ("घोड़ा c7 पर"). In move lists, use English SAN letters, which Indian players meet online. The glossary governs.
- **Glossary (`src/i18n/glossary.md`).** This is a draft that a Hindi-speaking chess player must check before release.

| English | Hindi (draft) |
|---|---|
| King | राजा |
| Queen | रानी (also called वज़ीर) |
| Rook | हाथी |
| Bishop | ऊँट |
| Knight | घोड़ा |
| Pawn | प्यादा |
| Check | शह |
| Checkmate | शह और मात |
| Stalemate | स्टेलमेट (गतिरोध) |
| Castling | कैसलिंग |
| Fork | फ़ोर्क (दोहरा हमला) |
| Pin | पिन |
| Capture | मारना / कब्ज़ा करना |

- `check-i18n.mjs` fails if a key is missing in either file, or if any key in the code isn't in `en.json`. It warns (doesn't fail) when a Hindi value is identical to English, because that may be untranslated.
- **Fonts:** import `@fontsource/noto-sans` and `@fontsource/noto-sans-devanagari` (400 and 600 weights only). Use `font-family: "Noto Sans", "Noto Sans Devanagari", system-ui, sans-serif;`. Test Hindi rendering in Chrome on Android and Safari on iOS.

**Sample strings for the sample lessons.** The Hindi is a draft to be checked by a native speaker.

`en.json` (excerpt):
```json
{
  "lesson.L1-U05-01.title": "How the knight moves",
  "lesson.L1-U05-01.e1.prompt": "Tap every square this knight can move to.",
  "lesson.L1-U05-01.e1.hint": "The knight moves in an L: two squares one way, then one square to the side.",
  "lesson.L1-U05-01.e1.explain": "From the centre, a knight reaches 8 squares. It also jumps over pieces in its way.",
  "lesson.L1-U05-01.e2.prompt": "Now the knight is in the corner. Tap every square it can reach.",
  "lesson.L1-U05-01.e2.hint": "Count the L-shapes that stay on the board.",
  "lesson.L1-U05-01.e2.explain": "In the corner, a knight has only 2 moves. Knights are strongest near the centre.",
  "lesson.L1-U05-01.e3.prompt": "Capture the black rook with your knight.",
  "lesson.L1-U05-01.e3.hint": "Find the L-shape that lands on the rook.",
  "lesson.L1-U05-01.e3.explain": "A knight captures by landing on the piece's square, the same way it moves.",
  "lesson.L2-U03-01.title": "Mate in one",
  "lesson.L2-U03-01.e1.prompt": "Checkmate in one move.",
  "lesson.L2-U03-01.e1.hint": "Black's own pawns block the king's escape.",
  "lesson.L2-U03-01.e1.explain": "Ra8 is a back-rank mate: the king is trapped behind its own pawns.",
  "lesson.L2-U03-01.e2.prompt": "Checkmate in one move. There are two ways; find one.",
  "lesson.L2-U03-01.e2.hint": "Your king can help the queen.",
  "lesson.L2-U03-01.e2.explain": "Qa8 and Qg7 both mate. Your king covers the escape squares.",
  "lesson.L2-U03-01.e3.prompt": "Which move is better?",
  "lesson.L2-U03-01.e3.r0": "exd5 wins a whole knight for free.",
  "lesson.L2-U03-01.e3.r1": "e5 ignores the free knight.",
  "lesson.L2-U03-01.e3.explain": "When a piece is undefended, taking it is often the best move. Always check what you can capture.",
  "lesson.L3-U01-01.title": "Your first fork",
  "lesson.L3-U01-01.e1.prompt": "Find a move that attacks two black pieces at once, then win one.",
  "lesson.L3-U01-01.e1.hint": "Look for a knight check that also hits the rook.",
  "lesson.L3-U01-01.e1.explain": "Nc7+ attacks the king and the rook together. The king must move, so the rook falls."
}
```

`hi.json` (same keys, excerpt, draft):
```json
{
  "lesson.L1-U05-01.title": "घोड़ा कैसे चलता है",
  "lesson.L1-U05-01.e1.prompt": "हर उस खाने पर टैप करें जहाँ यह घोड़ा जा सकता है।",
  "lesson.L1-U05-01.e1.hint": "घोड़ा L की तरह चलता है: एक तरफ़ दो खाने, फिर बगल में एक खाना।",
  "lesson.L1-U05-01.e1.explain": "बीच से घोड़ा 8 खानों तक पहुँचता है। यह रास्ते के मोहरों के ऊपर से कूद भी सकता है।",
  "lesson.L1-U05-01.e3.prompt": "अपने घोड़े से काले हाथी को मारें।",
  "lesson.L2-U03-01.title": "एक चाल में मात",
  "lesson.L2-U03-01.e1.prompt": "एक चाल में शह और मात दें।",
  "lesson.L3-U01-01.title": "आपका पहला फ़ोर्क",
  "lesson.L3-U01-01.e1.prompt": "ऐसी चाल ढूँढें जो एक साथ दो काले मोहरों पर हमला करे, फिर एक को जीतें।"
}
```
Fill in every remaining key in `hi.json`. Mark machine-drafted Hindi with a `"_review": ["key", …]` list at the top of the file. The UI ignores that list, and check-i18n prints it.

---

## 16. Design system (`src/styles/tokens.css`)

Original look. Don't use Chess.com's green/cream or Lichess's brown board.

```css
:root {
  --sq-light: #F3E9D2;  /* sand */
  --sq-dark:  #4F7C82;  /* muted teal */
  --hl-selected: rgba(255, 196, 0, .55);
  --hl-target: rgba(20, 20, 20, .25);  /* dot */
  --hl-right: #2E9E5B;
  --hl-wrong: #D64545;
  --hl-last: rgba(255, 214, 102, .45);

  --bg: #FBFAF7; --surface: #FFFFFF; --text: #1E2424; --text-2: #5B6565;
  --brand: #2F6F73; --brand-2: #F2A33A; --xp: #7A5AF8; --streak: #F2711C;

  --radius: 14px; --space: 8px;
  --font: "Noto Sans", "Noto Sans Devanagari", system-ui, sans-serif;
  --step-0: 16px; --step-1: 18px; --step-2: 22px; --step-3: 28px;
}
@media (prefers-color-scheme: dark) { /* add a dark theme with the same names */ }
```
- Buttons: full width on mobile, 52 px tall for primary actions.
- Motion: respect `prefers-reduced-motion` (no shake, no confetti).
- Sounds: off by default, with a toggle in Profile. Use original or CC0 files only.

---

## 17. Gamification rules (pure functions, unit-tested)

**XP (`xp.ts`)**
- Lesson complete: 10. Perfect lesson: +5. Unit test passed: +20. Practice puzzle solved: +2.
- Replaying a finished lesson earns 5 (no perfect bonus), so XP can't be farmed quickly.

**Day boundary**
- Use the device's local date: `Intl.DateTimeFormat` with the resolved time zone, formatted `YYYY-MM-DD`.
- Never use UTC dates for streaks. India is UTC+5:30, so a UTC date would break streaks before 5:30 AM.

**Streak (`streak.ts`)**
- A day "counts" when the player finishes ≥ 1 lesson or solves ≥ 5 practice puzzles.
- On the first counting activity of a day (`today`):
  - if `lastActiveDate == today` → no change;
  - if `lastActiveDate == yesterday` → `current += 1`;
  - if exactly one day was missed and `freezes > 0` → consume 1 freeze, record the missed date in `freezeUsedDates`, and `current += 1`;
  - otherwise → `current = 1`.
  - Then set `lastActiveDate = today` and `best = max(best, current)`.
- **Freezes:** earn 1 each time `current` hits a multiple of 7, max 2 saved.
- **Display:** if `lastActiveDate` is neither today nor yesterday, and no freeze covers the gap, show the streak as 0 (at risk is shown as grey).
- Unit tests must cover:
  - same-day repeat;
  - next day;
  - one missed day with and without a freeze;
  - two missed days;
  - crossing midnight IST;
  - a changed device time zone (just use the new local date; don't crash).

**Daily goal:** 1, 3 or 5 lessons (practice sets of 10 puzzles count as 1). Show a ring in the top bar and a small celebration when it's met.

**Badges:** one per level, earned when every unit of that level is `done` or `testedOut`. For levels above 3 nothing can be earned in v1.

**Unlocks (`unlocks.ts`)**
- Unit 1 of `startLevel` is open.
- A unit opens when the previous unit is `done` or `testedOut`.
- A unit is `done` when all of its lessons are completed **or** its unit test is passed.

**Hearts:** not in v1 (`features.hearts = false`). Leave a single `canStartLesson()` function that returns true, so hearts could be added later in one place.

---

## 18. PWA, offline and privacy

### 18.1 `vite-plugin-pwa` config
- `registerType: 'prompt'`, so the update toast appears (section 14).
- **Manifest:**
  - `name: "ChessPath"`, `short_name: "ChessPath"`, `start_url: "/"`, `display: "standalone"`;
  - `background_color: "#FBFAF7"`, `theme_color: "#2F6F73"`;
  - icons 192, 512 and maskable 512;
  - `lang` per build default `en`.
- `index.html` also gets:
  - `<link rel="apple-touch-icon" href="/icons/apple-touch-icon-180.png">`
  - `<meta name="theme-color">`
  - a proper `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`.
- **Workbox:**
  - Precache: the app shell (JS, CSS, HTML), fonts, `en.json`/`hi.json`, all lesson JSON, piece SVGs, sounds and icons.
  - Runtime: `/puzzles/*.json` → `StaleWhileRevalidate` (they are also copied into IndexedDB).
  - `/api/*` → `NetworkOnly`. Never cache rating calls in the service worker.
  - SPA fallback: `navigateFallback: '/index.html'`, with `/api/` in the denylist.
- Keep the precache under about 5 MB. Puzzles are *not* precached; they load on demand.

### 18.2 Offline behaviour
- After the first visit, lessons, the path, the profile and saved puzzles all work in flight mode.
- Rating import and puzzle downloads show the offline state.

### 18.3 Optional milestone counting (off by default; ask Shashank before enabling)
- **Purpose:** the Phase 0 go/stop gate needs "how many starters finished lesson 5".
- **Preferred approach:** Cloudflare Web Analytics, which is free and cookieless. Count virtual page views on `/m/started` and `/m/lesson-5-done`.
- If SPA route changes aren't counted by the beacon, report that and propose the simplest alternative. Don't build one without asking.
- If enabled, add one line to the welcome screen and Profile: "We count anonymous visits to improve lessons. No names, no ratings."

### 18.4 Privacy
- No accounts, no cookies, no third-party trackers.
- All progress stays on the device.
- The rating import sends only the username to Chess.com or Lichess (directly or through `/api/rating`).
- Add a short `/privacy` page saying exactly this, linked from Profile.

---

## 19. Testing and quality

**Unit tests (Vitest), required:**
- `mapRatingToLevel`: every band edge in section 10.4.
- `sixPuzzleCheck` and `tenPuzzleTest`: scripted sequences.
- `checkAnswer`: each exercise type, right/wrong/edge cases (illegal move, promotion).
- `streak`, `xp`, `unlocks`: as in section 17.
- `import-puzzles` row transform: take a real CSV row, apply the first move, and check that `fen` has the player to move.
- `usernames`: valid and invalid examples.
- `rating.ts` function: mock `fetch`; reject a bad `site`; reject a bad username; 404 → 404; 429 → 429 with Retry-After; never return the upstream body.

**Component tests:** the lesson player happy path with a sample lesson. A wrong-twice path re-queues the exercise.

**E2E (Phase 8, Playwright, Chromium + WebKit, device profiles "Pixel 7" and "iPhone 14"):**
1. Onboarding as "I'm new" → Home → finish L1-U05-01 → XP +10/15 → streak 1.
2. Import flow with `/api/rating` **mocked** (never hit the real APIs in CI) → placement check → result.
3. Offline: load once, go offline, reload, then open and finish a lesson.
4. Hindi: switch language, check the lesson prompt is Hindi, then reload; it stays Hindi.

**Manual checklist for Shashank (each phase lists its own):** real Android phone in Chrome; installed PWA; flight mode; Hindi rendering; tap targets usable one-handed.

**Lighthouse (Phase 8):** run on the deployed preview. Targets:
- PWA installable: yes;
- Accessibility ≥ 90;
- Performance ≥ 85 on mobile;
- Best Practices ≥ 90.

**Accessibility:**
- Every square is a button with `aria-label` ("e4, white knight"), localised.
- The instruction line is an `aria-live="polite"` region for feedback.
- Colour isn't the only signal: right/wrong also shows an icon and text.
- Contrast is at least WCAG AA.

---

## 20. Deploy

**Main path: Cloudflare Pages (free plan; ask Shashank before creating the account or deploying).**
- Free plan limits:
  - 500 builds a month;
  - 20,000 files;
  - 25 MiB per file;
  - Pages Functions count toward Workers' free plan: 100,000 requests a day and 10 ms CPU per request.
- **Option A, Git:**
  1. Push to a **private** GitHub repo; Shashank creates it.
  2. Connect it in the Cloudflare dashboard.
  3. Build command `npm run build`, output `dist`.
  4. The `functions/` folder is picked up automatically.
  5. Set `CONTACT_EMAIL` as an environment variable.
- **Option B, direct upload:** `npx wrangler pages deploy dist` (Wrangler opens a browser login; Shashank signs in himself).
- Every branch or upload gets an **https preview URL**. Use it to test installing the PWA on the phone.
- **SPA routing:** with no top-level `404.html`, Pages serves `index.html` for unknown paths. Confirm on the preview that `/practice` loads on refresh.
- **Domain:** the free `*.pages.dev` address is fine for Phases 0 and 1. A custom domain is optional and Shashank's decision (it costs money).

**Alternative: Vercel (only if Shashank asks).**
- Move `functions/api/rating.ts` to `api/rating.ts` as a Vercel Function, with the same logic. Use a simple in-memory or no cache instead of the Workers Cache API.
- Add `vercel.json` with a rewrite of all non-`/api` paths to `/index.html`.
- Check Vercel's current free (Hobby) plan limits and terms first. Hobby has historically been for non-commercial use, which matters once Pro payments exist.

---

## 21. Build phases (do one at a time; stop after each)

Each phase ends with:
- `npm run typecheck && npm run lint && npm test && npm run validate` all green (run them one by one on Windows PowerShell 5.1);
- a short report: what was built, the test results, anything that differed from this brief;
- a hand-check list for Shashank.

**Phase 0: Project setup**
- **Do:**
  - `git init`;
  - Vite React-TS scaffold;
  - install the section 4 packages;
  - ESLint and Prettier;
  - `.gitattributes`, `.gitignore`;
  - `CLAUDE.md` (section 1 rules);
  - README with run commands;
  - `tokens.css`, AppShell with tab bar;
  - empty routes for all 9 screens;
  - i18n wired with 5 sample keys in en/hi;
  - Dexie schema.
- **Accept when:**
  - `npm run dev` shows the shell;
  - switching language changes the sample text;
  - `npm run dev -- --host` opens on the phone;
  - all checks pass.

**Phase 1: Board and exercise engine**
- **Do:**
  - the board spike (section 13.1), then `Board.tsx`;
  - `checkAnswer.ts` + tests;
  - the 4 exercise components;
  - `validate-lessons.mjs` (all section 8.4 checks);
  - the 3 sample lessons + strings;
  - the Lesson and Lesson complete screens (XP shown, not saved yet).
- **Accept when:**
  - all 3 sample lessons play on the phone with taps;
  - wrong answers show the hint, then the answer;
  - the validator catches a deliberately broken move (add a test fixture).

**Phase 2: Rating import**
- **Do:**
  - `usernames.ts`, `fetchRating.ts`, `mapRatingToLevel.ts` + tests;
  - `functions/api/rating.ts` + tests;
  - Your level and Rating import screens with all states.
- **Accept when:**
  - Shashank imports **his own** Chess.com or Lichess rating on his phone;
  - the report says whether `via` was `browser` or `proxy` for each site;
  - `npm run fn:dev` serves `/api/rating` locally.

**Phase 3: Puzzles and placement**
- **Do:**
  - `import-puzzles.mjs` (run it on Shashank's downloaded file);
  - `puzzleStore.ts`, `selectPuzzles.ts`;
  - six-puzzle check, ten-puzzle test + tests;
  - Placement screen; level saved; 11.3 behaviour.
- **Accept when:**
  - `public/puzzles/*` exist under 25 MiB each;
  - the theme-tag list is printed and section 9's themes are confirmed or corrected;
  - the placement result is right for scripted answers;
  - the stored `fen` has the player to move.

**Phase 4: Path, progress and gamification**
- **Do:**
  - `levels.ts` with all 26 units;
  - Home path with states and the unit sheet;
  - progress saving;
  - XP, streak, freezes, daily goal, badges, unlocks + tests;
  - unit test and test-out;
  - the Lesson complete screen wired to real data.
- **Accept when:**
  - finishing lessons opens the next unit;
  - the streak survives a reload;
  - a faked date change (dev-only debug panel) shows the streak and freeze rules working.

**Phase 5: Practice and Profile**
- **Do:**
  - Practice screen (missed puzzles + themed sets);
  - Profile (all section 14 items);
  - credits and LICENSES.md;
  - privacy page;
  - reset flow.
- **Accept when:**
  - missed puzzles reappear in Practice;
  - reset clears everything after typing RESET.

**Phase 6: Content skeleton and Hindi**
- **Do:**
  - lesson files for all 26 units: 3 complete lessons for each level-1 unit, and the rest as TODO stubs listed in `content/TODO.md`;
  - every UI string in `hi.json`, with the `_review` list;
  - the glossary.
- **Accept when:**
  - the validator passes and prints the counts;
  - check-i18n passes;
  - Hindi renders correctly on the phone.

**Phase 7: PWA and offline**
- **Do:**
  - vite-plugin-pwa config (section 18);
  - icons (original, simple);
  - install prompt + iOS tip;
  - update toast;
  - `storage.persist`.
- **Accept when:**
  - on a **deployed preview** (ask first), Shashank installs it to the home screen;
  - it opens in standalone mode;
  - in flight mode he can finish a lesson;
  - deploying a change shows the update toast.

**Phase 8: Hardening**
- **Do:**
  - Playwright E2E (section 19);
  - Lighthouse fixes;
  - accessibility pass;
  - error boundaries on every route;
  - a 404 screen;
  - performance: lazy-load the Practice and Profile routes.
- **Accept when:** the E2E tests pass on Chromium and WebKit, and the Lighthouse targets are met.

**Phase 9: Phase-0 test release**
- **Do (with Shashank's OK):**
  - production deploy;
  - optional milestone counting (section 18.3);
  - a one-page "How to test" note he can share in WhatsApp groups.
- **Accept when:** 10 lessons are available in Hindi and English, and the site works on 3 different phones.

---

## 22. Later phases (design notes only; don't build in v1)

- **Play vs computer and Stockfish.** The plan doc's decision stands, and both options need a lawyer's check before launch:
  - **(a) Server-side Stockfish.** A small server or container runs the Stockfish binary and returns moves through an API. GPLv3 says mere interaction over a network, with no copy transferred, isn't "conveying", so the site's code can stay closed. It costs money and needs internet.
  - **(b) In-browser WASM.** Every visitor downloads Stockfish, so its source must be offered under GPL-3.0. Whether the site's own code must also be GPL is unsettled, so assume yes. Lichess open-sources its whole site.
  - Keep any engine behind an `EngineProvider` interface (`getBestMove(fen, level)`), so either can be plugged in.
- **Laptop-only lesson checking (`scripts/stockfish-check.mjs`, optional, can be done in any phase if Shashank wants):**
  - Shashank installs Stockfish on his laptop himself.
  - The script runs it as a child process over UCI to confirm that each `makeMove` "specific" answer is the engine's top move, or within 50 centipawns.
  - It writes a report.
  - Nothing from Stockfish is ever copied into `src/`, `public/` or `functions/`.
- **Accounts and sync** (Supabase): move Dexie data to an account on sign-up; leagues (30 players by weekly XP, top 7 move up); friends.
- **Reminders:** web push needs a server to send. On iPhone it only works for a site added to the Home Screen, on iOS 16.4+.
- **Spaced review:** missed puzzles return after 1, 3, 7 and 14 days.
- **Rating tracker:** re-read the rating monthly, with permission, and show the change since joining.
- **Levels 4–10:** each needs a 2,000+ rated reviewer to check every lesson.
- **Payments (Pro):** Razorpay or Stripe through a server. There's no app-store cut on the web; gateway fees apply.

---

## 23. Definition of done for v1

- All 9 screens work on a 360 px-wide Android phone in Chrome and in the installed PWA, in English and Hindi.
- Rating import works for Chess.com and Lichess (browser or proxy), and placement gives sensible levels.
- At least 10 complete lessons, enough for the Phase-0 test. All 26 units are present. Every lesson passes the validator.
- Offline lessons work after the first visit.
- All tests are green, and Lighthouse targets are met.
- README explains how to run, test, add a lesson, re-import puzzles and deploy, written for a non-developer.
- `LICENSES.md` lists every third-party asset and package licence. The Lichess credit is shown in-app.
