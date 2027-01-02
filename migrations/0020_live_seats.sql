-- The live game each player is in, shared by every queue (quick pairing, club arenas, challenges), so nobody is put into two at once.
CREATE TABLE IF NOT EXISTS live_seats (
  sub TEXT PRIMARY KEY,
  game_id TEXT NOT NULL,
  at INTEGER NOT NULL
);
CREATE TRIGGER IF NOT EXISTS erase_live_seat AFTER DELETE ON players BEGIN
  DELETE FROM live_seats WHERE sub=OLD.sub;
END;
