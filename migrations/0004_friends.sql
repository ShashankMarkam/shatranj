-- Friends, friend requests and challenges. A friendship is one row per pair: `low` and `high` are the two user ids in sorted order.
CREATE TABLE IF NOT EXISTS friendships (
  low TEXT NOT NULL,
  high TEXT NOT NULL,
  requester TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'accepted')),
  created_at INTEGER NOT NULL,
  PRIMARY KEY (low, high)
);
CREATE INDEX IF NOT EXISTS friendships_high ON friendships (high);

-- A game one friend has opened for another. It disappears from the list after an hour or when the friend dismisses it.
CREATE TABLE IF NOT EXISTS challenges (
  game_id TEXT PRIMARY KEY,
  from_sub TEXT NOT NULL,
  to_sub TEXT NOT NULL,
  tc_base INTEGER NOT NULL,
  tc_inc INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS challenges_to ON challenges (to_sub, created_at);

-- When the player was last seen using the app while signed in (updated at most every five minutes).
ALTER TABLE players ADD COLUMN last_seen INTEGER NOT NULL DEFAULT 0;
