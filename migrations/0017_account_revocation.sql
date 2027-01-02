-- Hash a subject rather than retaining the deleted public identity.
-- Pending deletion blocks access even with a newly issued cookie; only deletion retry is allowed.
CREATE TABLE IF NOT EXISTS account_revocations (
  subject_hash TEXT PRIMARY KEY,
  revoked_at INTEGER NOT NULL,
  pending INTEGER NOT NULL DEFAULT 1
);

CREATE TRIGGER IF NOT EXISTS erase_late_player_data AFTER DELETE ON players BEGIN
  DELETE FROM ratings WHERE sub=OLD.sub;
  DELETE FROM live_games WHERE white=OLD.sub OR black=OLD.sub;
  DELETE FROM sync WHERE sub=OLD.sub;
  UPDATE games SET white_sub=NULL,white_username='deleted',white_name='',pgn=REPLACE(pgn,'[White "'||OLD.username||'"]','[White "deleted"]') WHERE white_sub=OLD.sub;
  UPDATE games SET black_sub=NULL,black_username='deleted',black_name='',pgn=REPLACE(pgn,'[Black "'||OLD.username||'"]','[Black "deleted"]') WHERE black_sub=OLD.sub;
END;
