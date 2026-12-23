-- May your friends send you a game challenge? 1 yes (default), 0 no. Invite links you share yourself are not affected.
ALTER TABLE players ADD COLUMN accept_challenges INTEGER NOT NULL DEFAULT 1;
