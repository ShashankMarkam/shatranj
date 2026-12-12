-- Rated play and the fair-play tools. Ratings are Glicko-2, one row per player and speed.
CREATE TABLE IF NOT EXISTS ratings (
  sub TEXT NOT NULL,
  speed TEXT NOT NULL,
  rating REAL NOT NULL,
  rd REAL NOT NULL,
  vol REAL NOT NULL,
  games INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (sub, speed)
);
-- Blocking: the blocked player cannot send you requests or be paired with you.
CREATE TABLE IF NOT EXISTS blocks (
  blocker TEXT NOT NULL,
  blocked TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (blocker, blocked)
);
CREATE INDEX IF NOT EXISTS blocks_blocked ON blocks (blocked);
-- Reports are only stored; the owner reads them in the Cloudflare dashboard.
CREATE TABLE IF NOT EXISTS reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  reporter TEXT NOT NULL,
  reported TEXT NOT NULL,
  game_id TEXT,
  reason TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS reports_reporter ON reports (reporter, created_at);
ALTER TABLE players ADD COLUMN accept_requests INTEGER NOT NULL DEFAULT 1;
ALTER TABLE players ADD COLUMN strikes INTEGER NOT NULL DEFAULT 0;
ALTER TABLE players ADD COLUMN rated_ban_until INTEGER NOT NULL DEFAULT 0;
ALTER TABLE games ADD COLUMN rated INTEGER NOT NULL DEFAULT 0;
ALTER TABLE games ADD COLUMN rating_change TEXT;
