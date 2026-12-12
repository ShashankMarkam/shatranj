-- Clubs: a public name and description, an owner and members. Slug is the lower-case name, so names are unique ignoring case.
CREATE TABLE IF NOT EXISTS clubs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  owner TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS club_members (
  club_id INTEGER NOT NULL,
  sub TEXT NOT NULL,
  joined_at INTEGER NOT NULL,
  PRIMARY KEY (club_id, sub)
);
CREATE INDEX IF NOT EXISTS club_members_sub ON club_members (sub);
