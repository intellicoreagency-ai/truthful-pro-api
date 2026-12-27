-- Confirmation links: every link emailed for an address (welcome 01, manager 02, reminder 03)
-- stays valid until expiry or first use, instead of the newest link invalidating earlier ones.
-- Hashes only; rows are deleted on confirmation or when a new address is set.
CREATE TABLE email_confirm_tokens (
  hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  purpose TEXT NOT NULL CHECK (purpose IN ('current','pending')),
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX email_confirm_tokens_user ON email_confirm_tokens(user_id);
