-- Public identity for online play. Username is the unique handle other players see; display name and avatar are shown with it.
CREATE TABLE IF NOT EXISTS players (
  sub TEXT PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL DEFAULT '',
  avatar TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
