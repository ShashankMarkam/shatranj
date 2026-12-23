-- Clubs grow up: a profile, roles, join requests and invites, posts (chat, announcements, notes, forum), a log, and team events.
ALTER TABLE clubs ADD COLUMN icon TEXT NOT NULL DEFAULT 'person';
ALTER TABLE clubs ADD COLUMN category TEXT NOT NULL DEFAULT '';
ALTER TABLE clubs ADD COLUMN country TEXT NOT NULL DEFAULT '';
ALTER TABLE clubs ADD COLUMN private INTEGER NOT NULL DEFAULT 0;
ALTER TABLE clubs ADD COLUMN about_members TEXT NOT NULL DEFAULT '';
ALTER TABLE clubs ADD COLUMN invite TEXT NOT NULL DEFAULT '';
-- role: '' member, 'coordinator', 'admin'. The owner stays clubs.owner. mute: alert bits switched off. seen: newest post read.
ALTER TABLE club_members ADD COLUMN role TEXT NOT NULL DEFAULT '';
ALTER TABLE club_members ADD COLUMN mute INTEGER NOT NULL DEFAULT 0;
ALTER TABLE club_members ADD COLUMN seen INTEGER NOT NULL DEFAULT 0;
-- a row is either someone asking to join (invited = 0) or an invitation waiting for them (invited = 1)
CREATE TABLE IF NOT EXISTS club_requests (
  club_id INTEGER NOT NULL,
  sub TEXT NOT NULL,
  invited INTEGER NOT NULL DEFAULT 0,
  message TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  PRIMARY KEY (club_id, sub)
);
CREATE INDEX IF NOT EXISTS club_requests_sub ON club_requests (sub);
CREATE TABLE IF NOT EXISTS club_posts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  club_id INTEGER NOT NULL,
  sub TEXT NOT NULL,
  kind TEXT NOT NULL,
  parent INTEGER NOT NULL DEFAULT 0,
  title TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS club_posts_club ON club_posts (club_id, kind, id);
CREATE INDEX IF NOT EXISTS club_posts_sub ON club_posts (sub, created_at);
CREATE INDEX IF NOT EXISTS club_posts_parent ON club_posts (parent);
CREATE TABLE IF NOT EXISTS club_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  club_id INTEGER NOT NULL,
  sub TEXT NOT NULL,
  action TEXT NOT NULL,
  target TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS club_log_club ON club_log (club_id, id);
-- team matches (club against club, one daily game per board): asked -> open (players sign up) -> playing
CREATE TABLE IF NOT EXISTS club_matches (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  club_a INTEGER NOT NULL,
  club_b INTEGER NOT NULL,
  base INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'asked',
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS club_match_players (
  match_id INTEGER NOT NULL,
  club_id INTEGER NOT NULL,
  sub TEXT NOT NULL,
  PRIMARY KEY (match_id, sub)
);
CREATE TABLE IF NOT EXISTS club_match_games (
  match_id INTEGER NOT NULL,
  board INTEGER NOT NULL,
  game_id TEXT NOT NULL,
  white_club INTEGER NOT NULL,
  PRIMARY KEY (match_id, board)
);
-- arenas: members of one club play each other for a set time
CREATE TABLE IF NOT EXISTS club_arenas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  club_id INTEGER NOT NULL,
  base INTEGER NOT NULL,
  inc INTEGER NOT NULL,
  starts_at INTEGER NOT NULL,
  ends_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS club_arena_games (
  arena_id INTEGER NOT NULL,
  game_id TEXT NOT NULL,
  PRIMARY KEY (arena_id, game_id)
);
-- vote chess: two clubs, the members of the side to move vote; the most voted move is played when the time is up
CREATE TABLE IF NOT EXISTS club_vote_games (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  club_a INTEGER NOT NULL,
  club_b INTEGER NOT NULL,
  moves TEXT NOT NULL DEFAULT '',
  hours INTEGER NOT NULL,
  turn_ends INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'asked',
  result TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS club_votes (
  game_id INTEGER NOT NULL,
  ply INTEGER NOT NULL,
  sub TEXT NOT NULL,
  move TEXT NOT NULL,
  PRIMARY KEY (game_id, ply, sub)
);
-- a reported message is kept with the report, so it can still be read after it is deleted
ALTER TABLE reports ADD COLUMN note TEXT;
