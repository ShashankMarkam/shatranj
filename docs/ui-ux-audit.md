# UI/UX audit, 2026-12-24

Method: every route screenshotted at 390x844, 768x1024 and 1280x800 (light, English, signed out, seeded history), plus
states that need a tap (live bot game, review, answered lesson, sheets, dark, Hindi, fresh visitor) at 360x740.
Not covered: signed-in screens, a live online game, clubs and player pages, large text, 1920 wide.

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

## Bigger changes, not made (need Shashank's call)
1. Today leads with Play online; the coach's next step is one of three equal cards. A single "do this now" would serve guided learning.
2. Onboarding (/welcome, /start) is a rank wheel with five ways forward. A three-card choice would be quicker, but it replaces the current canvas design.
3. Type scale: 30 font sizes and 20 corner radii across the style sheets. Folding them into 6 and 4 steps touches every screen and needs its own pass.
4. The six wide-screen "desk" pages show an example board that does nothing; it could preview the hovered choice.
