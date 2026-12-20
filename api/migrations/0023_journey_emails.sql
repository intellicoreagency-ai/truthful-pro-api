-- App journey emails: request received, documents needed. The outbox CHECK lists the kinds, so the table is rebuilt (rows kept).
-- users.email_lang: the app language (ar, en, ru, zh, fr, ur) used to pick the email template; users.language stays ar/en.
ALTER TABLE users ADD COLUMN email_lang TEXT;

CREATE TABLE email_outbox_v2 (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  kind TEXT NOT NULL CHECK (kind IN ('welcome','invoice','request_received','documents_needed')),
  ref_id TEXT NOT NULL DEFAULT '',           -- invoice document id (invoice); request id (request_received); request id:timestamp (documents_needed)
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','sent','failed','skipped')),
  attempts INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  created_at INTEGER NOT NULL,
  sent_at INTEGER
);
INSERT INTO email_outbox_v2 (id,user_id,kind,ref_id,status,attempts,last_error,created_at,sent_at) SELECT id,user_id,kind,ref_id,status,attempts,last_error,created_at,sent_at FROM email_outbox;
DROP TABLE email_outbox;
ALTER TABLE email_outbox_v2 RENAME TO email_outbox;
CREATE UNIQUE INDEX email_outbox_once ON email_outbox(user_id, kind, ref_id);
CREATE INDEX email_outbox_pending ON email_outbox(status, created_at);
