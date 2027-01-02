-- A request that was already under way when an account was deleted must not write anything back.
-- The player row is deleted last, so these run after the other clean-up and catch what arrived meanwhile.
CREATE TRIGGER IF NOT EXISTS erase_late_social_data AFTER DELETE ON players BEGIN
  DELETE FROM friendships WHERE low=OLD.sub OR high=OLD.sub;
  DELETE FROM challenges WHERE from_sub=OLD.sub OR to_sub=OLD.sub;
  DELETE FROM blocks WHERE blocker=OLD.sub OR blocked=OLD.sub;
  DELETE FROM races WHERE a=OLD.sub OR b=OLD.sub;
  DELETE FROM club_members WHERE sub=OLD.sub;
  DELETE FROM club_requests WHERE sub=OLD.sub;
  DELETE FROM reports WHERE reporter=OLD.sub OR reported=OLD.sub;
END;
-- A game archived just after its player was deleted is made anonymous as it arrives.
CREATE TRIGGER IF NOT EXISTS anonymise_late_game AFTER INSERT ON games BEGIN
  UPDATE games SET white_sub=NULL, white_username='deleted', white_name='', pgn=REPLACE(pgn,'[White "'||white_username||'"]','[White "deleted"]')
    WHERE id=NEW.id AND white_sub IS NOT NULL AND NOT EXISTS (SELECT 1 FROM players WHERE sub=NEW.white_sub);
  UPDATE games SET black_sub=NULL, black_username='deleted', black_name='', pgn=REPLACE(pgn,'[Black "'||black_username||'"]','[Black "deleted"]')
    WHERE id=NEW.id AND black_sub IS NOT NULL AND NOT EXISTS (SELECT 1 FROM players WHERE sub=NEW.black_sub);
END;
