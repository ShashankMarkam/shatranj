# UI/UX audit, 2026-12-24

Method: every route screenshotted at 390x844, 768x1024 and 1280x800 (light, English, signed out, seeded history).
States after a tap at 360x740: bot game in progress, resign, game over, wrong and solved puzzle, answered lesson,
finished review, sheets, dark, Hindi, fresh visitor. Changed screens also at 320x640 and 1920x1080.
Not covered: signed-in screens, a live online game, clubs and player pages, largest text size.

## Keep
- Hawa palette, hand-drawn icons, stamps, Sheru, the board-plus-panel layout on wide screens, bottom tabs on phones.
- One header (back arrow and title) on inner pages; pinned primary button; empty states that offer the next action.
- Famous games, lesson and puzzle screens: board first, one row of controls.

## Fix
| # | Where | Problem | Severity | Status |
|---|---|---|---|---|
| 1 | /me/path/exam, small phone | Second footer button runs off the screen | High | Fixed |
| 2 | /play/review, Analyse | "No game to review yet" although history has games | High | Fixed |
| 3 | Six sign-in walls | The way out without an account is a 21px text link | High | Fixed |
| 4 | Top bar | Brand link 28px high, streak link 22px wide (aim 44px) | Medium | Fixed |
| 5 | /me | Seventh tile orphaned; Game history repeats Analyse | Medium | Fixed |
| 6 | /me | Profile says "Pawn" (XP rank), The Path says "Bishop" (stage) | Medium | Fixed |
| 7 | /donate | Title centred, unlike every other header | Low | Fixed |
| 8 | /train/openings | Four rows of controls before the first opening | Medium | Fixed |
| 9 | /start | "Swipe left or right" instruction beside arrows that already say it | Low | Fixed |
| 10 | Settings | "Gameplay" and "Play and access" read as the same thing | Low | Fixed |
| 11 | /train/openings/mine | "Pick an opening below" with nothing below | Low | Fixed |

| 12 | Today | No single next step: Play online led, the training step was one card of three | High | Fixed |
| 13 | Settings > Gameplay | Repeated five switches and piece movement from Board and sound | Medium | Fixed |
| 14 | Stamp album | Part-filled bar with no label beside "0 of 35" | Low | Fixed |

## Still open
1. Type scale: 30 font sizes and 20 corner radii across the style sheets. Folding them into a few steps touches every screen.
2. The wide-screen pages with an example board that does nothing, and the small board under the menu on tablets.
3. Onboarding keeps the rank picker from the current canvas design.

## Principles borrowed (from search excerpts, not full reading)
| Source | Principle | Here |
|---|---|---|
| [Apple](https://developer.apple.com/design/tips) | Touch targets of at least 44x44 points | Top bar links enlarged |
| [NN/g](https://www.nngroup.com/videos/progressive-disclosure/) | Defer secondary options | Openings sort moved into Filters |
| [Duolingo](https://blog.duolingo.com/new-duolingo-home-screen-design) | One obvious next step | Today leads with the training step; everything else stays reachable |
| [Linear](https://linear.app/now/how-we-redesigned-the-linear-ui) | Do not compete for attention you have not earned | Play online is now a secondary button on Today |
| [Stripe](https://stripe.com/en-es/blog/accessible-color-systems) | Check contrast perceptually | Palette unchanged; not measured |
| Notion | Empty states carry one primary action | Repertoire empty state reworded |

Arc: nothing usable found. Chess sites: see `world-class-plan.md`.
