-- Client (customer) passkeys, completely separate from staff passkeys (0004):
-- separate credential table, separate challenge table, namespaced user handle
-- ("client:<user_id>"), and a separately configured RP ID / origin list
-- (CLIENT_WEBAUTHN_RP_ID / CLIENT_WEBAUTHN_ORIGINS). A credential enrolled for
-- staff can never authenticate a client and vice versa: each sign-in path only
-- ever looks in its own table, and enrolment rejects a credential id that
-- already exists in the other namespace.
-- Numbered 0028 because 0026/0027 are taken by an unmerged PR; the gap is
-- harmless for D1, and this file can be renumbered before merge if that PR
-- is abandoned.
CREATE TABLE client_passkeys (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  credential_id TEXT NOT NULL UNIQUE,
  public_key TEXT NOT NULL,
  counter INTEGER NOT NULL DEFAULT 0,
  transports TEXT,
  device_name TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  last_used_at INTEGER
);
CREATE INDEX idx_client_passkeys_user ON client_passkeys(user_id);
CREATE TABLE client_webauthn_challenges (
  id TEXT PRIMARY KEY,
  challenge TEXT NOT NULL,
  purpose TEXT NOT NULL CHECK (purpose IN ('register','login')),
  user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
  rp_id TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  used_at INTEGER
);
