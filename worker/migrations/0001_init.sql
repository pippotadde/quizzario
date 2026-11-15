-- Schema of ARCHITECTURE.md §7: users with a personal code, sessions, progress as one JSON per user.
CREATE TABLE users (
  id         TEXT PRIMARY KEY,          -- random UUID
  code_hash  TEXT NOT NULL UNIQUE,      -- HMAC-SHA256(code, secret)
  created_at INTEGER NOT NULL,
  last_seen  INTEGER
);
CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,          -- SHA-256 of the cookie token
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);
CREATE INDEX sessions_user ON sessions(user_id);
CREATE TABLE progress (
  user_id    TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  data       TEXT NOT NULL,             -- S as JSON, same format as claude.ai
  ver        INTEGER NOT NULL,          -- S.ver
  rev        INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
