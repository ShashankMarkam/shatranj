# Phase 2 research: play online, friends, search, fair play, notifications

Read on 2026-12-12 from Chess.com (logged in, desktop width only; nothing clicked that sends, changes or buys) and Lichess (logged out, 375 px wide). Structure and behaviour only: no artwork, sounds or account details are recorded here (rule 4).

## What the two sites do

| Feature | Chess.com | Lichess | Take for Shatranj |
|---|---|---|---|
| Start a game | Time-control picker (default 15+10), big Start Game, then Custom Challenge, Play a Friend, Tournaments. Counters: players now, games today | Quick pairing grid of 11 time controls grouped Bullet / Blitz / Rapid / Classical, tabs for Lobby and Correspondence, Create lobby game, Challenge a friend, Play against computer | Grid of time controls grouped by speed, one tap to seek. Challenge a friend is the first mode shipped |
| Challenge a friend | Create Challenge Link, Friend Link, Send Email Invite | Challenge a friend sheet: variant, unlimited / real time / correspondence, side White / Random / Black | A link that opens a game; side choice; no email invites |
| Friends | Friends page: Friend Link, Find Friends, search by name or username, list sorted by last online, per-row challenge and message, friends leaderboard per mode | "Follow" model, one-way | Friend requests, list by last online, challenge from the row, small friends leaderboard later |
| Player search | Members page: online / new / total counts, titled players, search by name, filter by country | Players page: leaderboard, online players list with ratings | Search by username only |
| Privacy controls | Who can message, who can challenge (everyone / friends / nobody, rematches still allowed), who sees your friends and activity, block list | Block, play bans for abandoners | Who can challenge (everyone / friends / nobody) and a block list. Nothing else at launch |
| Fair play | Written policy: own moves only, no engines or tools, no help, no rating manipulation, no account sharing; detection is server side | FAQ: automatic rating refund to opponents of marked cheaters (their 40 latest rated games in the last 5 days); temporary "play ban" for players who often leave games, growing with repeats; engines banned even in correspondence | See "Fair play" below |
| Ratings | Per time control | Glicko-2, new players 1500 ± 1000 with a "?" until settled; no points back for lag or disconnect | Per speed (bullet, blitz, rapid, classical). Glicko-2 with a "?" until settled |
| Notifications | Settings grid with Email / Mobile / Web switches. Play: daily moves, game alerts. Features: streak, puzzle, game review, lesson reminders. Social: friend requests, messages | In-app bell, optional browser pop-ups | In-app bell first. Browser pop-ups and reminders later |

## What this means for hosting (checked against Cloudflare's pricing page)

- Live games need a **Durable Object** (one per game) holding the position and clocks, over a WebSocket. The Workers **Free** plan allows these, **SQLite-backed only**.
- Free daily limits (reset 00:00 UTC): 100,000 requests, 13,000 GB-seconds of compute, 5 million row reads, **100,000 row writes**, 5 GB stored. Past a limit, operations start failing until the reset. There is no surprise bill on the free plan.
- WebSocket messages count 20 to 1 as requests, and an idle game with **hibernation** costs no compute. A chess game is about 80 messages, so message volume is no problem.
- **The binding limit is row writes.** Saving every move is one write, so about 1,250 full games a day, or fewer if chat and clock ticks also write. I would write the move list once per move and nothing else, and show a "busy, try later" message instead of failing mid-game.
- **Pages Functions cannot define Durable Objects.** They must live in a separate Worker, which is a second thing to deploy and bind. Today's `functions/` stays as it is.

## Fair play: what is and is not possible

Rule 2 bans any engine in `functions/` and the server, so **the server cannot detect engine use**. What we can do honestly:

1. The server checks every move for legality and keeps the clocks. Nobody can cheat the rules or the clock.
2. In a live game the app switches off the hint button, analysis board, bots and opening trainer.
3. Report and block. Reports are stored for you to read; there is no automatic punishment.
4. Leaving: an abort in the first two moves costs nothing; after that a disconnect runs the clock; repeated abandoning gives a short rated-play ban.
5. **Launch online play as casual (unrated).** A rated pool only makes sense once there are people to police, and anything rated invites rating manipulation.

This is weaker than the two big sites. It should be described to players as "friendly play".

## Honest scale note

Quick pairing needs several people online at once. With about 20 testers it would mostly find nobody. Friends and challenge links work with two people, so they come first, and quick pairing comes last.

## Proposed order inside Phase 2

1. **Public identity:** claim a unique username on the server (the only thing others see, plus the avatar icon; never the Google name, email or photo).
2. **Challenge a friend by link,** live game in a Durable Object, clocks, resign, draw offer, abandon handling, rematch. Casual only. The finished game is saved on the device (rule 7), not on the server.
3. **Friends:** requests, list by last online, challenge from the row, player search by username.
4. **Notifications:** in-app bell for friend requests and challenges.
5. **Fair play pass:** report, block, who-can-challenge setting, abandon strikes.
6. **Quick pairing,** then rated play, only once there are enough players.
