-- Signing out ends that sign-in on the server too, not only in the browser. Only a hash of the token is kept, until it would have expired.
CREATE TABLE IF NOT EXISTS ended_sessions (
  token_hash TEXT PRIMARY KEY,
  expires INTEGER NOT NULL
);
