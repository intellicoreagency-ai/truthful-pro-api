-- Google / Apple sign-in: identities linked to an existing user (the user always has a WhatsApp-verified phone first).
CREATE TABLE user_identities (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  provider TEXT NOT NULL CHECK (provider IN ('google','apple')),
  subject TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE UNIQUE INDEX idx_identity_provider_subject ON user_identities(provider, subject);
CREATE INDEX idx_identity_user ON user_identities(user_id);
