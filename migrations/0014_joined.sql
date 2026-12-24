-- When an account was first saved, which happens seconds after the first sign-in. 0: joined before this was kept.
ALTER TABLE sync ADD COLUMN created_at INTEGER NOT NULL DEFAULT 0;
UPDATE sync SET created_at = COALESCE((SELECT p.created_at FROM players p WHERE p.sub = sync.sub), 0);
