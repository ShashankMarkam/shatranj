-- The week and hour leaderboards read the rated games finished since a moment; without this they read every game ever played.
CREATE INDEX IF NOT EXISTS games_rated_ended ON games (rated, ended_at);
