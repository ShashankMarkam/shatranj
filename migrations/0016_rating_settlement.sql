-- The ledger insert and BOTH rating updates are one atomic SQLite statement.
-- The caller compares each player's previous game count in the insert SELECT.
CREATE TABLE IF NOT EXISTS rating_settlements (
  game_id TEXT PRIMARY KEY,
  white_sub TEXT NOT NULL, black_sub TEXT NOT NULL, speed TEXT NOT NULL,
  wr REAL NOT NULL, wrd REAL NOT NULL, wvol REAL NOT NULL,
  br REAL NOT NULL, brd REAL NOT NULL, bvol REAL NOT NULL,
  change_json TEXT NOT NULL, settled_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS rating_settlements_white ON rating_settlements(white_sub);
CREATE INDEX IF NOT EXISTS rating_settlements_black ON rating_settlements(black_sub);
CREATE TRIGGER IF NOT EXISTS settle_both_ratings AFTER INSERT ON rating_settlements BEGIN
  INSERT INTO ratings (sub,speed,rating,rd,vol,games,updated_at)
    VALUES (NEW.white_sub,NEW.speed,NEW.wr,NEW.wrd,NEW.wvol,1,NEW.settled_at)
    ON CONFLICT(sub,speed) DO UPDATE SET rating=excluded.rating,rd=excluded.rd,vol=excluded.vol,games=games+1,updated_at=excluded.updated_at;
  INSERT INTO ratings (sub,speed,rating,rd,vol,games,updated_at)
    VALUES (NEW.black_sub,NEW.speed,NEW.br,NEW.brd,NEW.bvol,1,NEW.settled_at)
    ON CONFLICT(sub,speed) DO UPDATE SET rating=excluded.rating,rd=excluded.rd,vol=excluded.vol,games=games+1,updated_at=excluded.updated_at;
END;
CREATE TRIGGER IF NOT EXISTS erase_settlement_identity AFTER DELETE ON players BEGIN
  DELETE FROM rating_settlements WHERE white_sub=OLD.sub OR black_sub=OLD.sub;
END;
