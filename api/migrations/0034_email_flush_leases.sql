-- Cross-isolate exclusion for outbox delivery (no changes to existing emails).
CREATE TABLE email_flush_leases (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  token TEXT NOT NULL,
  expires_at INTEGER NOT NULL
);
-- Global expiry cleanup must not scan the whole counter table.
CREATE INDEX IF NOT EXISTS idx_rate_limits_window ON rate_limits(window);
