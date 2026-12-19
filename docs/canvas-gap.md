# Design canvas vs the app

Canvas: "shatranj-ui-ux" (90 boards: 84 phone, 6 desktop, plus the brief and feature map).
Status words: **Built** (the app already has it), **Now** (built in this pass), **Restyle** (exists, differs from the canvas), **Partial**, **Not built** (with the reason).
Decisions that keep the app different from the canvas on purpose are at the bottom.

## 1. First minute
| Board | App | Status |
|---|---|---|
| Main (Welcome) | `Welcome` | Built. One screen with three level cards (the 16 Dec onboarding), not the canvas's three steps. |
| YourLevel | `YourLevel` | Built, differs (slider and cards, not a swipeable rank). |
| Lesson0 (rules refresher) | `WhatIsChess` | Built. |
| PlacementCheck, PlacementResult | `PlacementCheck` | Built. The result is shown inside the check. |
| RatingImport | `RatingImport` | Built. |
| YourPlan | none | Not built. |

## 2. Today and the Path
| Board | App | Status |
|---|---|---|
| Today, TodayDark | `Today` | Built. |
| DoneForToday | stop card on `Today` | Built. |
| TodayOffline | `Today` | Partial (works offline, no offline banner). |
| StreakSheet | none (streak data exists) | Not built. |
| PathLadder, StageExam | none | Not built. The app uses nine rating levels, not six stages. |
| WeeklyPlan, WeeklyReport | none | Not built. |

## 3. Learn
| Board | App | Status |
|---|---|---|
| Learn | `Learn` | Built. |
| WatchCard | `LessonWatch` | Built. |
| Together | `SheruSheet`, staged hints | Partial. |
| LessonWrong, LookFirst, Lesson, LessonOptions, LessonComplete | `Lesson`, `LookFirst`, `LessonComplete` | Built. |
| LessonQuit | `Lesson` | Partial. |
| MiniGame, UnitTest | `MiniGame`, `UnitTest` | Built. |

## 4. Train
| Board | App | Status |
|---|---|---|
| Train, DailyPuzzle, Review, ThemeLevels, PuzzleStorm, PuzzleDone | `Train`, `DailyPuzzle`, `Review`, `ThemeLevels`, `PuzzleMode`, `PuzzlePlay` | Built. |
| PuzzleSuccess | `PuzzlePlay` | Partial. |
| Woodpecker | `Woodpecker` | **Now** (a set of 20, seven cycles). |
| Calculation | `Calculation` | **Now**. |
| BoardVision | `BoardVision` | **Now** (find the square, light or dark). |
| ClockTrainer | `ClockTrainer` | **Now** (bot games record time per move). |
| Openings, Repertoire | `Openings`, `OpeningTrainer` | Built. |
| OpeningExplorer | none | Not built. |
| Endgames, EndgameDrill | `Endgames`, `EndgameDrill` | Built. |

## 5. Play and analyse
| Board | App | Status |
|---|---|---|
| Play, BotSetup, BotGame, LiveGame, PlayOnline, DailyGames | `Play`, `BotGame`, `LiveGame`, `PlayOnline`, `MyGames` | Built. Bots are four, not 25 levels. |
| Reconnecting, GameOver | `LiveGame`, result card | Partial. |
| OverTheBoard | none | Not built. |
| Tournament | weekly arena in `Leaderboard` | Partial. |
| GameReview | `GameReview` | Built. |
| KeyMoment, PracticeThis | review moments | Partial. |
| Analyze | `Analyze`, `Analysis` | Built. |
| ImportGames | `Analysis` (paste a PGN) | Partial. |
| EmptyGames | `MyGames` | Built. |

## 6. Me, together, safety, access
| Board | App | Status |
|---|---|---|
| Me, Ratings, Insights, EditProfile, Credits | `Me`, `Ratings`, `Insights`, `EditProfile`, `Credits` | Built. |
| SkillMap | none | Not built. |
| Donate, Heritage | none | Not built. |
| Friends, Club, Leaderboard | `Friends`, `Club`, `Leaderboard` | Built. |
| ChatSettings | none | Not built. |
| CoachView | none | Not built: needs a student-coach link on the server. |
| ReportSheet, Privacy, NotFound | `ReportBlock`, `Privacy`, `ErrorPages` | Built. |
| KidMode | none | Not built: needs a legal check first. |
| Account, ResetProgress | `AccountPanel`, `Me` | Built. Google sign-in only, no phone sign-in. |
| FairPlay | none | Not built. |
| ScreenReader, Display, BoardSettings, DataOffline | `AccessSettings`, `BoardSettings` | Built. |
| Language | `AccessSettings` | Partial (no "how moves are written" choice). |

## 7. Desktop
D1 to D6 show a left rail with a help panel. The app has the same screens in a top bar layout. Status: Restyle.

## Left different on purpose
- **Sheru** stays hidden behind `features.sheru` (Shashank, 16 Dec). New screens carry the text; the pictures come back when the flag is flipped.
- **Tap-to-explain words** were removed on 16 Dec and are not brought back.
- **Starts at 600, no rules lessons:** the app keeps its 130 lessons and Lesson 0, with a default rating of 400.
- **25 Sheru levels:** the app has Stockfish bots and three Maia networks (1100, 1500, 1900).
- **Donate** needs a real UPI id from you; **phone sign-in**, **SMS or WhatsApp reminders**, **free-text chat for verified adults** and the **moderation console** need paid or legal work and are not built.
