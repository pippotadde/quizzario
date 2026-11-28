-- Schema of ARCHITECTURE.md §7: users with a personal code, sessions, progress per subject, daily usage counter.
-- All times are milliseconds since epoch.
CREATE TABLE users (
  id         TEXT PRIMARY KEY,          -- random UUID
  code_hash  TEXT NOT NULL UNIQUE,      -- HMAC-SHA256(code, secret)
  created_at INTEGER NOT NULL,
  last_seen  INTEGER NOT NULL
);
CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,          -- SHA-256 of the cookie token
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);
CREATE INDEX sessions_user ON sessions(user_id);
CREATE INDEX sessions_expires ON sessions(expires_at);
CREATE TABLE progress (
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subject    TEXT NOT NULL,             -- isSubjectId: reti, fisica2
  data       TEXT NOT NULL,             -- S as JSON, same format as claude.ai
  ver        INTEGER NOT NULL,          -- S.ver
  rev        INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, subject)
);
CREATE TABLE usage (
  day TEXT PRIMARY KEY,                 -- UTC date YYYY-MM-DD
  n   INTEGER NOT NULL
);
