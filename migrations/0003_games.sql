-- Finished online games, kept permanently (Shashank's decision, 2026-12-12). Subs are nulled when a player deletes their account.
CREATE TABLE IF NOT EXISTS games (
  id TEXT PRIMARY KEY,
  white_sub TEXT,
  black_sub TEXT,
  white_username TEXT NOT NULL,
  black_username TEXT NOT NULL,
  white_name TEXT NOT NULL DEFAULT '',
  black_name TEXT NOT NULL DEFAULT '',
  tc_base INTEGER NOT NULL,
  tc_inc INTEGER NOT NULL,
  result TEXT NOT NULL,
  reason TEXT NOT NULL,
  pgn TEXT NOT NULL,
  plies INTEGER NOT NULL,
  started_at INTEGER NOT NULL,
  ended_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS games_white ON games (white_sub, ended_at);
CREATE INDEX IF NOT EXISTS games_black ON games (black_sub, ended_at);
