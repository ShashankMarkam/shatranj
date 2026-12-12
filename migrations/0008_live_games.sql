-- Daily games that are still being played, so each player can find them again. The game itself lives in its Durable Object.
CREATE TABLE IF NOT EXISTS live_games (
  id TEXT PRIMARY KEY,
  white TEXT NOT NULL,
  black TEXT NOT NULL,
  white_name TEXT NOT NULL,
  black_name TEXT NOT NULL,
  tc_base INTEGER NOT NULL,
  turn TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS live_games_white ON live_games (white);
CREATE INDEX IF NOT EXISTS live_games_black ON live_games (black);
