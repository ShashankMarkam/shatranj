-- Puzzle races: two friends play the same Storm puzzles (same seed) when it suits each of them; the higher score wins.
CREATE TABLE IF NOT EXISTS races (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  a TEXT NOT NULL,
  b TEXT NOT NULL,
  seed INTEGER NOT NULL,
  a_score INTEGER,
  b_score INTEGER,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS races_a ON races (a);
CREATE INDEX IF NOT EXISTS races_b ON races (b);
