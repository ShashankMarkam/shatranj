# Chess.com: Friends and Clubs, end to end

Checked on 23 December 2026, signed in on a free account, at computer size (1280 x 900) and phone size (375 x 812).
Everything here was looked at only. Nothing was sent, joined, created or changed (see "What was not tested").

## The short answer

- **Friends is a way to start a game.** Every friend row, the profile and the play screen lead to "challenge" in one tap.
- **Chess.com does not wait for you to know a username.** You can add people by link, email, Google or Facebook contacts.
- **Friends give you something to compare.** A friends-only leaderboard sits beside the list.
- **Clubs are teams that play other teams.** Chat and forums support that; club matches are the reason to stay.
- **Shatranj has the basics of both.** The biggest gaps are a player profile, a friend link, and something to do inside a club.

## Friends

### 1. The Friends page

Four large buttons at the top, then search, then the list, with a leaderboard on the side.

| Button | What happens |
|---|---|
| Friend Link | Your own link. Whoever signs up from it becomes your friend. Copy, or share to Facebook or X. |
| Find Friends | Connect Google contacts or Facebook to see who already plays. |
| Send Email Invite | Type one or more email addresses. |
| Create Challenge Link | Pick game type, time, colour and rated, then copy the link and send it to anyone. |

The list:

- "Search by name or username", a friend count, and a sort menu (default: most recently online).
- Each row: photo, username, flag, flair, membership badge, last online.
- Three row buttons: **challenge**, **message**, and **more** (which holds only "Remove Friend").

### 2. Challenging a friend

The challenge button opens the normal play screen with the friend already filled in.

- Game type: Standard, Chess960, Bughouse, custom position or odds, 3 Check, Crazyhouse, King of the Hill, 4 Player, more.
- Time: Bullet (1, 1+1, 2+1), Blitz (3, 3+2, 5), Rapid (10, 10+5, 15+10), Daily (1, 3, 7 days), more.
- Rated on or off, colour (white, random, black).
- "Send Challenge", or "Challenge Link" to send it some other way.

The same screen has a **Players** tab: Friends, All Players and Streaming, with search, a status filter and each rating.

### 3. A friend's profile

- Challenge, Message and a "more" menu at the top.
- Join date, friend count, profile views, last online.
- Tabs: Overview, Games, Stats, Posts, Friends, Awards, Clubs.
- Below: ratings by time control and game history with a Review button.

### 4. Friends leaderboard

- On the side: top three for Blitz, Bullet, Rapid, Daily and Puzzles.
- Full page: rank, rating, won, drawn, lost. Menus switch time control and who is included.
- A side card shows your rating, percentile, world rank, record and where you sit on a rating curve.

### 5. Messages

A separate page with a list of conversations. It opens straight into one of them. I did not record what was in it.

## Clubs

### 1. Finding a club

- "Your Clubs" first, as picture cards with member counts.
- "Discover Clubs" with search (name, address, events), a location button and a filter.
- Each result: picture, member count, description and **how many of your friends are in it**.
- Side menu: Your Clubs, Local Clubs (a map), Local Events, Federations, Leagues, Daily Matches, Live Matches, Vote Chess, Create Club.
- "Clubs close to you" underneath.

### 2. A club you have not joined

- Picture, name, member count, country, description.
- Two buttons: **Join Club** and **Challenge**.
- Events: Upcoming, In Progress, Completed (mostly tournaments, with time control, start and player count).
- Side: About, Members, Club Events, Leaderboard, and the admins by rank (super admins, admins, coordinators).

### 3. A club you belong to

- Two main tabs: **Chat** and **Events**.
- Side: About, Announcements, Forums, Notes, Members, Events, Leaderboard, My Settings.
- My Settings picks alerts: new team match, vote chess match, note, announcement, forum topic, live events.
- In the large official club, the chat was mostly people advertising their own clubs and tournaments.

### 4. Running a club (admin)

- **Invite:** a link you can copy or reset, a limited number of invites (30 left), pick members, write a message.
- **New tournament or match:** Daily Match, Live Match, Vote Chess, Multi-Club Arena, and club-only tournaments.
- Also: challenges sent to other clubs, new announcement, audit log, landing page.
- **Settings:** picture, name (40 letters), category, country, private (admins approve each join), local club, public description, private description for members, advanced options.

### 5. Creating a club

One page with the same fields as settings. Name and public description are required.

### 6. Club matches

A list of club-against-club games with their status (open or running) and scores.
A first-visit popup explains why to join a club: represent it in matches, chat in private forums, organise a team.

## On a phone

- One column everywhere. The four friend buttons stack, then search, then the list.
- Friend rows keep only the "more" button.
- On a club page, Join and Challenge sit side by side and the events table folds into one "Events" button.
- Friends and messages have their own icons in the top bar.
- A free account sees adverts on almost every screen.

## Chess.com next to Shatranj

Shatranj's column comes from its code, not from a fresh click-through.

| | Chess.com | Shatranj today |
|---|---|---|
| Add by username | Yes | Yes, with accept, decline and cancel (50 pending at most) |
| Add by link | A link that makes you friends | A WhatsApp message with your username. The other person still has to search. |
| Email and contacts | Yes | No |
| Online status | Last online | Online now, or last seen |
| Challenge | One tap, many game types | One tap, standard chess |
| Challenge link | Yes | Yes (invite a friend to a game) |
| Player profile | Full page with tabs | None |
| Direct messages | Yes | No |
| Friends leaderboard | By time control, plus puzzles | Yes, a Friends view on the leaderboard |
| Block and report | Not checked | From a live game only, not from the friends list or search |
| Find clubs | Search, location, friends inside | Search by name, all or mine |
| Join a club | Open or approval | Open only |
| Inside a club | Chat, forums, announcements, events, leaderboard | Member list only |
| Club matches | Yes, several kinds | No |
| Admin tools | Invites, roles, log, settings | Delete the club |
| Limits | Not shown | 3 owned, 10 joined, 200 members |

## What to build next, in order

1. **A friend link.** Opening it sends the friend request by itself. Small job, and it removes the worst step.
2. **A player profile page:** photo, ratings, recent games, Challenge and Add friend. Friends, search, clubs and leaderboard rows all open it.
3. **Block and report on that profile**, so it is possible without first playing the person. Do this with number 2.
4. **A club leaderboard:** the member list ranked by rating. It reuses what the leaderboard already has.
5. **A weekly club puzzle race or arena.** This gives a club something to do without any chat.
6. **"2 of your friends are here"** on the club list.

Leave for later: forums, open chat and direct messages. They need someone to moderate them, and the official
Chess.com club chat shows what happens without enough of that. Contact import needs extra permission from Google and a
privacy review.

## What was not tested

Each of these would send something or change your account, so they need your go-ahead:

- Sending a friend request, removing a friend, or accepting one.
- Sending a challenge or a message.
- Copying a challenge link (that may create an open challenge).
- Sending an email invite, or connecting Google or Facebook contacts.
- Joining, leaving, creating or editing a club, or starting a match.

So the screens after those actions (the waiting state, what the other person receives, approval requests) are missing
from this report. A second account would be the clean way to test them.

One side effect: opening Messages showed your latest conversation, so it may now be marked as read.
