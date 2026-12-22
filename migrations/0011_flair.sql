-- The small picture a player wears beside their name. Public, like the username and avatar.
ALTER TABLE players ADD COLUMN flair TEXT NOT NULL DEFAULT '';
