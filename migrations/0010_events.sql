-- Anonymous usage counts, only from players who switched them on. One row per day, event and small key; no user id, no IP, no time of day.
CREATE TABLE IF NOT EXISTS events_daily (
  day  TEXT NOT NULL,
  name TEXT NOT NULL,
  key  TEXT NOT NULL DEFAULT '',
  n    INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, name, key)
);
