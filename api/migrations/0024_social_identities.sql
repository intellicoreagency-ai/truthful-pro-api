CREATE TABLE user_identities (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider TEXT NOT NULL CHECK (provider IN ('google', 'apple')),
  subject TEXT NOT NULL,
  email_hash TEXT,
  created_at INTEGER NOT NULL,
  UNIQUE (provider, subject)
);
CREATE INDEX idx_identity_user ON user_identities(user_id);

CREATE TABLE social_link_tokens (
  token_hash TEXT PRIMARY KEY,
  provider TEXT NOT NULL CHECK (provider IN ('google', 'apple')),
  subject TEXT NOT NULL,
  email_hash TEXT,
  expires_at INTEGER NOT NULL
);
CREATE INDEX idx_social_links_expiry ON social_link_tokens(expires_at);
