-- The leaderboard reads the best ratings of one speed.
CREATE INDEX IF NOT EXISTS ratings_speed_rating ON ratings (speed, rating DESC);
