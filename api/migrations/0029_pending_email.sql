-- Pending email change: a new address is stored separately and only replaces the current
-- (login / password-reset) address after its confirmation link is used. Until then the old
-- address keeps working and is notified of the requested change (when it was verified).
ALTER TABLE users ADD COLUMN pending_email_enc TEXT;
ALTER TABLE users ADD COLUMN pending_email_hash TEXT;
ALTER TABLE users ADD COLUMN pending_email_token_hash TEXT;
ALTER TABLE users ADD COLUMN pending_email_expires INTEGER;
CREATE UNIQUE INDEX idx_users_pending_email_hash ON users(pending_email_hash) WHERE pending_email_hash IS NOT NULL AND deleted_at IS NULL;
