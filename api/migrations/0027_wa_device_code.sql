-- WhatsApp sign-in hardening: new devices must type the 6-digit code replied on WhatsApp;
-- automatic sign-in only from a device that previously signed into the same account.
ALTER TABLE wa_challenges ADD COLUMN device_hash TEXT;
ALTER TABLE wa_challenges ADD COLUMN reply_code_hash TEXT;
ALTER TABLE wa_challenges ADD COLUMN reply_expires_at INTEGER;
ALTER TABLE wa_challenges ADD COLUMN reply_attempts INTEGER NOT NULL DEFAULT 0;
CREATE TABLE known_devices (
  user_id TEXT NOT NULL,
  device_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  last_seen_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, device_hash)
);
